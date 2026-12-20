from functools import wraps
from typing import Any, Dict, Optional, Tuple
import requests
from flask import g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash
from config import Config
from db import Database, new_id, utc_now_iso

TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7  # 7 days


def _serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(Config.SECRET_KEY, salt="medicare360-auth-v1")


def issue_local_token(user_id: str, email: str) -> str:
    return _serializer().dumps({"sub": user_id, "email": email})


def verify_local_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        payload = _serializer().loads(token, max_age=TOKEN_MAX_AGE_SECONDS)
        user = Database.select_one("profiles", {"id": payload["sub"]})
        if not user:
            return None
        return sanitize_profile(user)
    except (BadSignature, SignatureExpired):
        return None


def verify_supabase_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        resp = requests.get(
            f"{Config.SUPABASE_URL}/auth/v1/user",
            headers={
                "apikey": Config.SUPABASE_ANON_KEY,
                "Authorization": f"Bearer {token}",
            },
            timeout=10,
        )
        if resp.status_code != 200:
            return None
        supa_user = resp.json()
        user_id = supa_user.get("id")
        if not user_id:
            return None
        profile = Database.select_one("profiles", {"id": user_id}, access_token=token)
        if not profile:
            profile = Database.insert(
                "profiles",
                {
                    "id": user_id,
                    "email": supa_user.get("email", ""),
                    "full_name": (supa_user.get("user_metadata") or {}).get("full_name", ""),
                },
                access_token=token,
            )
        return sanitize_profile(profile)
    except requests.RequestException:
        return None


def sanitize_profile(user: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in user.items() if k != "password_hash"}


def extract_bearer_token() -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()
    return None


def register_user(email: str, password: str, full_name: str) -> Tuple[Optional[Dict[str, Any]], Optional[str], Optional[str]]:
    email = email.strip().lower()
    if Config.supabase_enabled():
        try:
            resp = requests.post(
                f"{Config.SUPABASE_URL}/auth/v1/signup",
                headers={
                    "apikey": Config.SUPABASE_ANON_KEY,
                    "Content-Type": "application/json",
                },
                json={"email": email, "password": password, "data": {"full_name": full_name}},
                timeout=15,
            )
            data = resp.json()
            if resp.status_code >= 400:
                return None, None, data.get("msg") or data.get("error_description") or "Registration failed."
            session_token = data.get("access_token")
            user_obj = data.get("user") or {}
            user_id = user_obj.get("id")
            if not user_id:
                return None, None, "Registration succeeded; please confirm your email before signing in."
            profile = {
                "id": user_id,
                "email": email,
                "full_name": full_name,
            }
            if session_token:
                try:
                    profile = Database.insert("profiles", profile, access_token=session_token)
                except Exception:
                    pass
                return sanitize_profile(profile), session_token, None
            return None, None, "Account created. Please verify your email address and then sign in."
        except requests.RequestException as exc:
            return None, None, f"Could not reach Supabase Auth: {exc}"

    existing = Database.select_one("profiles", {"email": email})
    if existing:
        return None, None, "An account with this email already exists."

    user_id = new_id()
    now = utc_now_iso()
    created = Database.insert(
        "profiles",
        {
            "id": user_id,
            "email": email,
            "password_hash": generate_password_hash(password, method="pbkdf2:sha256"),
            "full_name": full_name.strip(),
            "created_at": now,
            "updated_at": now,
        },
    )
    token = issue_local_token(user_id, email)
    return sanitize_profile(created), token, None


def login_user(email: str, password: str) -> Tuple[Optional[Dict[str, Any]], Optional[str], Optional[str]]:
    email = email.strip().lower()
    if Config.supabase_enabled():
        try:
            resp = requests.post(
                f"{Config.SUPABASE_URL}/auth/v1/token?grant_type=password",
                headers={
                    "apikey": Config.SUPABASE_ANON_KEY,
                    "Content-Type": "application/json",
                },
                json={"email": email, "password": password},
                timeout=15,
            )
            data = resp.json()
            if resp.status_code >= 400:
                return None, None, data.get("error_description") or data.get("msg") or "Invalid email or password."
            token = data.get("access_token")
            user_obj = data.get("user") or {}
            user_id = user_obj.get("id")
            profile = Database.select_one("profiles", {"id": user_id}, access_token=token) if user_id else None
            if not profile and user_id:
                profile = Database.insert(
                    "profiles",
                    {
                        "id": user_id,
                        "email": email,
                        "full_name": (user_obj.get("user_metadata") or {}).get("full_name", ""),
                    },
                    access_token=token,
                )
            return sanitize_profile(profile or {"id": user_id, "email": email}), token, None
        except requests.RequestException as exc:
            return None, None, f"Could not reach Supabase Auth: {exc}"

    user = Database.select_one("profiles", {"email": email})
    if not user or not check_password_hash(user.get("password_hash", ""), password):
        return None, None, "Invalid email or password."
    token = issue_local_token(user["id"], user["email"])
    return sanitize_profile(user), token, None


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = extract_bearer_token()
        if not token:
            return jsonify({"error": "Authentication required. Please sign in."}), 401
        profile = verify_supabase_token(token) if Config.supabase_enabled() else verify_local_token(token)
        if not profile:
            return jsonify({"error": "Invalid or expired session. Please sign in again."}), 401
        g.current_user = profile
        g.access_token = token
        return fn(*args, **kwargs)

    return wrapper
