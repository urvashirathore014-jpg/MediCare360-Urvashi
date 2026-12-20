import os
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, Dict, List

from flask import Flask, g, jsonify, request, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename

from ai_engine import generate_medical_response
from auth import login_user, register_user, require_auth, sanitize_profile
from config import Config
from db import Database, init_db, utc_now_iso
from ocr_engine import extract_text_from_file, generate_summary, ocr_capabilities, parse_lab_text
from reference_data import (
    MEDICINE_REFERENCE,
    PUBLIC_HEALTH_SCHEMES,
    PUBLIC_HELPLINES,
    RURAL_AWARENESS_GUIDES,
    SYMPTOM_CATALOG,
    WOMENS_HEALTH_ARTICLES,
)

app = Flask(__name__)
app.config["SECRET_KEY"] = Config.SECRET_KEY
app.config["MAX_CONTENT_LENGTH"] = Config.MAX_CONTENT_LENGTH

CORS(
    app,
    resources={r"/api/*": {"origins": Config.ALLOWED_ORIGINS}},
    supports_credentials=True,
    allow_headers=["Content-Type", "Authorization"],
)

init_db()


def _allowed_ext(filename: str, allowed: set) -> bool:
    return "." in filename and filename.rsplit(".", 1)[-1].lower() in allowed


def _save_user_file(user_id: str, file_storage) -> Dict[str, Any]:
    Config.ensure_dirs()
    user_dir = (Config.UPLOAD_DIR / user_id).resolve()
    user_dir.mkdir(parents=True, exist_ok=True)
    orig_name = secure_filename(file_storage.filename or "document")
    unique_name = f"{uuid.uuid4().hex}_{orig_name}"
    dest = (user_dir / unique_name).resolve()
    if not str(dest).startswith(str(user_dir)):
        raise ValueError("Invalid file path.")
    file_bytes = file_storage.read()
    dest.write_bytes(file_bytes)
    return {
        "file_name": orig_name,
        "file_mime": file_storage.mimetype or "application/octet-stream",
        "file_size": len(file_bytes),
        "stored_path": f"{user_id}/{unique_name}",
        "bytes": file_bytes,
    }


def _resolve_safe_upload(stored_path: str, user_id: str) -> Path:
    if not stored_path:
        raise FileNotFoundError("No file attached.")
    user_dir = (Config.UPLOAD_DIR / user_id).resolve()
    target = (Config.UPLOAD_DIR / stored_path).resolve()
    if not str(target).startswith(str(user_dir)) or not target.exists():
        raise FileNotFoundError("File not found.")
    return target


def _remove_file_quietly(stored_path: str, user_id: str) -> None:
    try:
        target = _resolve_safe_upload(stored_path, user_id)
        target.unlink()
    except Exception:
        pass


def _valid_date_str(val: str) -> bool:
    try:
        date.fromisoformat(val)
        return True
    except Exception:
        return False


def _clean_str(val: Any, max_len: int = 500) -> str:
    return str(val or "").strip()[:max_len]


@app.errorhandler(413)
def handle_large_file(_err):
    return jsonify({"error": "File is too large. Maximum allowed size is 10 MB."}), 413


@app.errorhandler(Exception)
def handle_unexpected(err):
    app.logger.exception("Unhandled API error: %s", err)
    return jsonify({"error": "An internal server error occurred."}), 500


# ---------------------------------------------------------------------------
# System Health
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health_check():
    return jsonify({
        "status": "ok",
        "service": "MediCare360 API",
        "database_mode": Database.mode(),
        "ai_engine": "gemini-llm" if Config.GEMINI_API_KEY else "python-tfidf-nlp",
        "ocr": ocr_capabilities(),
    })


# ---------------------------------------------------------------------------
# Authentication & Profile
# ---------------------------------------------------------------------------
@app.post("/api/auth/register")
def api_register():
    data = request.get_json(silent=True) or {}
    email = _clean_str(data.get("email"), 180).lower()
    password = str(data.get("password") or "")
    full_name = _clean_str(data.get("full_name"), 120)

    if not email or "@" not in email:
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters long."}), 400
    if not full_name:
        return jsonify({"error": "Please enter your full name."}), 400

    profile, token, error = register_user(email, password, full_name)
    if error:
        return jsonify({"error": error}), 400
    return jsonify({"user": profile, "token": token, "database_mode": Database.mode()}), 201


@app.post("/api/auth/login")
def api_login():
    data = request.get_json(silent=True) or {}
    email = _clean_str(data.get("email"), 180).lower()
    password = str(data.get("password") or "")
    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    profile, token, error = login_user(email, password)
    if error:
        return jsonify({"error": error}), 401
    return jsonify({"user": profile, "token": token, "database_mode": Database.mode()})


@app.get("/api/auth/me")
@require_auth
def api_me():
    return jsonify({"user": g.current_user, "database_mode": Database.mode()})


@app.post("/api/auth/logout")
@require_auth
def api_logout():
    return jsonify({"message": "Signed out successfully."})


@app.get("/api/profile")
@require_auth
def get_profile():
    return jsonify({"profile": g.current_user})


@app.put("/api/profile")
@require_auth
def update_profile():
    data = request.get_json(silent=True) or {}
    allowed_fields = {
        "full_name", "phone", "date_of_birth", "gender", "blood_group",
        "location", "preferred_language", "font_scale", "low_bandwidth_mode",
        "allergies", "chronic_conditions", "emergency_contact_name", "emergency_contact_phone",
    }
    updates: Dict[str, Any] = {}
    for field in allowed_fields:
        if field in data:
            if field == "low_bandwidth_mode":
                updates[field] = bool(data[field])
            elif field == "preferred_language":
                lang = str(data[field])
                if lang in {"en", "hi", "bn", "ta"}:
                    updates[field] = lang
            elif field == "font_scale":
                scale = str(data[field])
                if scale in {"normal", "large", "xlarge"}:
                    updates[field] = scale
            elif field == "date_of_birth":
                dob = _clean_str(data[field], 20)
                if dob and not _valid_date_str(dob):
                    return jsonify({"error": "Invalid date of birth format (use YYYY-MM-DD)."}), 400
                updates[field] = dob or None if Config.supabase_enabled() else dob
            else:
                updates[field] = _clean_str(data[field], 300)

    if not updates:
        return jsonify({"error": "No valid profile fields provided."}), 400

    updated = Database.update("profiles", {"id": g.current_user["id"]}, updates, access_token=g.access_token)
    return jsonify({"profile": sanitize_profile(updated or {**g.current_user, **updates})})


# ---------------------------------------------------------------------------
# Dashboard & Global Search
# ---------------------------------------------------------------------------
@app.get("/api/dashboard")
@require_auth
def get_dashboard():
    uid = g.current_user["id"]
    tok = g.access_token
    today_str = date.today().isoformat()

    reports = Database.select("lab_reports", {"user_id": uid}, order_by="report_date", desc=True, limit=4, access_token=tok)
    all_reports = Database.select("lab_reports", {"user_id": uid}, access_token=tok)
    medicines = Database.select("medicines", {"user_id": uid, "status": "active"}, order_by="created_at", desc=True, access_token=tok)
    appointments = Database.select("appointments", {"user_id": uid}, order_by="appointment_date", desc=False, access_token=tok)
    upcoming_appts = [a for a in appointments if a.get("status") == "upcoming" and (a.get("appointment_date") or "") >= today_str][:5]
    symptoms = Database.select("symptom_logs", {"user_id": uid}, order_by="observed_date", desc=True, limit=5, access_token=tok)
    records = Database.select("health_records", {"user_id": uid}, access_token=tok)
    notifications = Database.select("notifications", {"user_id": uid}, order_by="created_at", desc=True, limit=10, access_token=tok)

    refill_soon = []
    soon_cutoff = (date.today() + timedelta(days=7)).isoformat()
    for med in medicines:
        rd = med.get("refill_date") or ""
        if rd and rd <= soon_cutoff:
            refill_soon.append(med)

    return jsonify({
        "counts": {
            "active_medicines": len(medicines),
            "upcoming_appointments": len([a for a in appointments if a.get("status") == "upcoming"]),
            "lab_reports": len(all_reports),
            "health_records": len(records),
            "symptoms_logged": len(symptoms),
            "unread_notifications": len([n for n in notifications if not n.get("is_read")]),
        },
        "recent_reports": reports,
        "medicine_reminders": medicines[:5],
        "refill_soon": refill_soon,
        "upcoming_appointments": upcoming_appts,
        "recent_symptoms": symptoms,
        "notifications": notifications,
        "awareness_updates": [
            {"title": a["title"], "category": a["category"], "summary": a["summary"]}
            for a in WOMENS_HEALTH_ARTICLES[:2]
        ] + [
            {"title": g_item["title"], "category": "Community Health", "summary": g_item["en"]}
            for g_item in RURAL_AWARENESS_GUIDES[:2]
        ],
    })


@app.get("/api/search")
@require_auth
def global_search():
    q = _clean_str(request.args.get("q"), 100).lower()
    if not q:
        return jsonify({"results": []})
    uid = g.current_user["id"]
    tok = g.access_token
    hits: List[Dict[str, str]] = []

    for r in Database.select("health_records", {"user_id": uid}, access_token=tok):
        if q in (r.get("title", "") + " " + r.get("category", "") + " " + r.get("notes", "")).lower():
            hits.append({"type": "Health Record", "title": r["title"], "subtitle": r.get("record_date", ""), "route": "/records"})
    for m in Database.select("medicines", {"user_id": uid}, access_token=tok):
        if q in (m.get("name", "") + " " + m.get("dosage", "")).lower():
            hits.append({"type": "Medicine", "title": m["name"], "subtitle": m.get("dosage", ""), "route": "/pharmacy"})
    for lr in Database.select("lab_reports", {"user_id": uid}, access_token=tok):
        if q in (lr.get("report_title", "") + " " + lr.get("lab_name", "")).lower():
            hits.append({"type": "Lab Report", "title": lr["report_title"], "subtitle": lr.get("report_date", ""), "route": "/lab-scanner"})
    for s in Database.select("symptom_logs", {"user_id": uid}, access_token=tok):
        if q in (s.get("symptom_name", "") + " " + s.get("notes", "")).lower():
            hits.append({"type": "Symptom Log", "title": s["symptom_name"], "subtitle": s.get("observed_date", ""), "route": "/symptom-tracker"})
    for a in Database.select("appointments", {"user_id": uid}, access_token=tok):
        if q in (a.get("doctor_name", "") + " " + a.get("facility", "") + " " + a.get("specialty", "")).lower():
            hits.append({"type": "Appointment", "title": a["doctor_name"], "subtitle": a.get("appointment_date", ""), "route": "/elderly-care"})
    for med_ref in MEDICINE_REFERENCE:
        if q in (med_ref["name"] + " " + med_ref["uses"]).lower():
            hits.append({"type": "Medicine Reference", "title": med_ref["name"], "subtitle": med_ref["category"], "route": "/pharmacy"})
    for art in WOMENS_HEALTH_ARTICLES:
        if q in (art["title"] + " " + art["summary"]).lower():
            hits.append({"type": "Health Guide", "title": art["title"], "subtitle": art["category"], "route": "/womens-health"})

    return jsonify({"results": hits[:20]})


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------
@app.get("/api/notifications")
@require_auth
def list_notifications():
    items = Database.select("notifications", {"user_id": g.current_user["id"]}, order_by="created_at", desc=True, access_token=g.access_token)
    return jsonify({"notifications": items})


@app.put("/api/notifications/<notif_id>/read")
@require_auth
def mark_notification_read(notif_id: str):
    updated = Database.update(
        "notifications",
        {"id": notif_id, "user_id": g.current_user["id"]},
        {"is_read": True},
        access_token=g.access_token,
    )
    if not updated:
        return jsonify({"error": "Notification not found."}), 404
    return jsonify({"notification": updated})


@app.put("/api/notifications/read-all")
@require_auth
def mark_all_notifications_read():
    items = Database.select("notifications", {"user_id": g.current_user["id"], "is_read": False}, access_token=g.access_token)
    for item in items:
        Database.update("notifications", {"id": item["id"], "user_id": g.current_user["id"]}, {"is_read": True}, access_token=g.access_token)
    return jsonify({"updated": len(items)})


@app.delete("/api/notifications/<notif_id>")
@require_auth
def delete_notification(notif_id: str):
    Database.delete("notifications", {"id": notif_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


# ---------------------------------------------------------------------------
# Module A: Women's Healthcare
# ---------------------------------------------------------------------------
@app.get("/api/womens-health/articles")
@require_auth
def get_womens_articles():
    return jsonify({"articles": WOMENS_HEALTH_ARTICLES})


@app.get("/api/womens-health/cycles")
@require_auth
def list_cycles():
    cycles = Database.select(
        "menstrual_cycles",
        {"user_id": g.current_user["id"]},
        order_by="start_date",
        desc=True,
        access_token=g.access_token,
    )
    # Compute transparent cycle statistics strictly from the user's own entries
    stats = {"average_cycle_days": None, "next_estimated_start": None, "total_logged": len(cycles)}
    if len(cycles) >= 2:
        sorted_asc = sorted(cycles, key=lambda c: c["start_date"])
        diffs = []
        for i in range(1, len(sorted_asc)):
            try:
                d1 = date.fromisoformat(sorted_asc[i - 1]["start_date"])
                d2 = date.fromisoformat(sorted_asc[i]["start_date"])
                diff = (d2 - d1).days
                if 14 <= diff <= 60:
                    diffs.append(diff)
            except ValueError:
                continue
        if diffs:
            avg = round(sum(diffs) / len(diffs))
            last_start = date.fromisoformat(sorted_asc[-1]["start_date"])
            stats["average_cycle_days"] = avg
            stats["next_estimated_start"] = (last_start + timedelta(days=avg)).isoformat()
    return jsonify({"cycles": cycles, "stats": stats})


@app.post("/api/womens-health/cycles")
@require_auth
def create_cycle():
    data = request.get_json(silent=True) or {}
    start_date = _clean_str(data.get("start_date"), 20)
    end_date = _clean_str(data.get("end_date"), 20)
    flow = _clean_str(data.get("flow_intensity", "medium"), 20).lower()

    if not start_date or not _valid_date_str(start_date):
        return jsonify({"error": "Valid start date (YYYY-MM-DD) is required."}), 400
    if end_date and (not _valid_date_str(end_date) or end_date < start_date):
        return jsonify({"error": "End date must be on or after start date."}), 400
    if flow not in {"light", "medium", "heavy", "spotting"}:
        flow = "medium"

    record = Database.insert(
        "menstrual_cycles",
        {
            "user_id": g.current_user["id"],
            "start_date": start_date,
            "end_date": end_date or (None if Config.supabase_enabled() else ""),
            "flow_intensity": flow,
            "symptoms": _clean_str(data.get("symptoms"), 300),
            "notes": _clean_str(data.get("notes"), 500),
        },
        access_token=g.access_token,
    )
    return jsonify({"cycle": record}), 201


@app.delete("/api/womens-health/cycles/<cycle_id>")
@require_auth
def delete_cycle(cycle_id: str):
    Database.delete("menstrual_cycles", {"id": cycle_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


# ---------------------------------------------------------------------------
# Module B: Rural Healthcare
# ---------------------------------------------------------------------------
@app.get("/api/rural/reference")
@require_auth
def get_rural_reference():
    return jsonify({
        "helplines": PUBLIC_HELPLINES,
        "awareness_guides": RURAL_AWARENESS_GUIDES,
        "public_schemes": PUBLIC_HEALTH_SCHEMES,
    })


@app.get("/api/rural/centres")
@require_auth
def list_centres():
    q = _clean_str(request.args.get("q"), 100).lower()
    centres = Database.select("healthcare_centres", {"user_id": g.current_user["id"]}, order_by="created_at", desc=True, access_token=g.access_token)
    if q:
        centres = [
            c for c in centres
            if q in (c.get("name", "") + " " + c.get("district", "") + " " + c.get("centre_type", "") + " " + c.get("services", "")).lower()
        ]
    return jsonify({"centres": centres})


@app.post("/api/rural/centres")
@require_auth
def create_centre():
    data = request.get_json(silent=True) or {}
    name = _clean_str(data.get("name"), 180)
    if not name:
        return jsonify({"error": "Hospital or clinic name is required."}), 400
    centre = Database.insert(
        "healthcare_centres",
        {
            "user_id": g.current_user["id"],
            "name": name,
            "centre_type": _clean_str(data.get("centre_type", "PHC"), 60),
            "district": _clean_str(data.get("district"), 100),
            "state": _clean_str(data.get("state"), 100),
            "address": _clean_str(data.get("address"), 300),
            "phone": _clean_str(data.get("phone"), 40),
            "services": _clean_str(data.get("services"), 300),
            "timings": _clean_str(data.get("timings"), 120),
            "is_verified": False,
        },
        access_token=g.access_token,
    )
    return jsonify({"centre": centre}), 201


@app.delete("/api/rural/centres/<centre_id>")
@require_auth
def delete_centre(centre_id: str):
    Database.delete("healthcare_centres", {"id": centre_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


# ---------------------------------------------------------------------------
# Module C: Medicine & Pharmacy
# ---------------------------------------------------------------------------
@app.get("/api/pharmacy/reference")
@require_auth
def search_medicine_reference():
    q = _clean_str(request.args.get("q"), 100).lower()
    if not q:
        return jsonify({"medicines": MEDICINE_REFERENCE})
    filtered = [
        m for m in MEDICINE_REFERENCE
        if q in (m["name"] + " " + m["category"] + " " + m["uses"]).lower()
    ]
    return jsonify({"medicines": filtered})


@app.get("/api/pharmacy/medicines")
@require_auth
def list_medicines():
    status_filter = _clean_str(request.args.get("status"), 20)
    filters: Dict[str, Any] = {"user_id": g.current_user["id"]}
    if status_filter in {"active", "completed", "paused"}:
        filters["status"] = status_filter
    meds = Database.select("medicines", filters, order_by="created_at", desc=True, access_token=g.access_token)
    return jsonify({"medicines": meds})


@app.post("/api/pharmacy/medicines")
@require_auth
def create_medicine():
    data = request.get_json(silent=True) or {}
    name = _clean_str(data.get("name"), 160)
    if not name:
        return jsonify({"error": "Medicine name is required."}), 400
    start_date = _clean_str(data.get("start_date"), 20) or date.today().isoformat()
    if not _valid_date_str(start_date):
        return jsonify({"error": "Invalid start date."}), 400
    end_date = _clean_str(data.get("end_date"), 20)
    if end_date and not _valid_date_str(end_date):
        return jsonify({"error": "Invalid end date."}), 400
    refill_date = _clean_str(data.get("refill_date"), 20)
    if refill_date and not _valid_date_str(refill_date):
        return jsonify({"error": "Invalid refill date."}), 400

    rem_qty = data.get("remaining_quantity")
    try:
        rem_qty_val = int(rem_qty) if rem_qty not in (None, "") else None
    except ValueError:
        return jsonify({"error": "Remaining quantity must be a whole number."}), 400

    med = Database.insert(
        "medicines",
        {
            "user_id": g.current_user["id"],
            "name": name,
            "dosage": _clean_str(data.get("dosage"), 100),
            "frequency": _clean_str(data.get("frequency", "once_daily"), 60),
            "schedule_times": _clean_str(data.get("schedule_times", "08:00"), 120),
            "start_date": start_date,
            "end_date": end_date or (None if Config.supabase_enabled() else ""),
            "prescribed_by": _clean_str(data.get("prescribed_by"), 120),
            "refill_date": refill_date or (None if Config.supabase_enabled() else ""),
            "remaining_quantity": rem_qty_val,
            "instructions": _clean_str(data.get("instructions"), 300),
            "status": "active",
            "is_elderly_priority": bool(data.get("is_elderly_priority", False)),
        },
        access_token=g.access_token,
    )

    if refill_date:
        Database.insert(
            "notifications",
            {
                "user_id": g.current_user["id"],
                "title": f"Refill reminder: {name}",
                "message": f"Planned refill date is {refill_date}. Verify availability with your pharmacy.",
                "category": "medicine",
                "is_read": False,
                "due_at": refill_date,
            },
            access_token=g.access_token,
        )

    return jsonify({"medicine": med}), 201


@app.put("/api/pharmacy/medicines/<med_id>")
@require_auth
def update_medicine(med_id: str):
    data = request.get_json(silent=True) or {}
    updates: Dict[str, Any] = {}
    if "status" in data and data["status"] in {"active", "completed", "paused"}:
        updates["status"] = data["status"]
    if "is_elderly_priority" in data:
        updates["is_elderly_priority"] = bool(data["is_elderly_priority"])
    if "remaining_quantity" in data:
        try:
            updates["remaining_quantity"] = int(data["remaining_quantity"]) if data["remaining_quantity"] not in (None, "") else None
        except ValueError:
            return jsonify({"error": "Invalid quantity."}), 400
    if "refill_date" in data:
        updates["refill_date"] = _clean_str(data["refill_date"], 20)
    if not updates:
        return jsonify({"error": "No valid updates provided."}), 400
    updated = Database.update("medicines", {"id": med_id, "user_id": g.current_user["id"]}, updates, access_token=g.access_token)
    if not updated:
        return jsonify({"error": "Medicine not found."}), 404
    return jsonify({"medicine": updated})


@app.delete("/api/pharmacy/medicines/<med_id>")
@require_auth
def delete_medicine(med_id: str):
    Database.delete("medicines", {"id": med_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


@app.post("/api/pharmacy/medicines/<med_id>/log")
@require_auth
def log_medicine_intake(med_id: str):
    data = request.get_json(silent=True) or {}
    med = Database.select_one("medicines", {"id": med_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    if not med:
        return jsonify({"error": "Medicine not found."}), 404
    status = _clean_str(data.get("status", "taken"), 20)
    if status not in {"taken", "skipped", "delayed"}:
        status = "taken"
    log = Database.insert(
        "medicine_logs",
        {
            "user_id": g.current_user["id"],
            "medicine_id": med_id,
            "taken_at": utc_now_iso(),
            "status": status,
            "notes": _clean_str(data.get("notes"), 240),
        },
        access_token=g.access_token,
    )
    if status == "taken" and isinstance(med.get("remaining_quantity"), int) and med["remaining_quantity"] > 0:
        Database.update(
            "medicines",
            {"id": med_id, "user_id": g.current_user["id"]},
            {"remaining_quantity": med["remaining_quantity"] - 1},
            access_token=g.access_token,
        )
    return jsonify({"log": log}), 201


@app.get("/api/pharmacy/logs")
@require_auth
def list_medicine_logs():
    logs = Database.select("medicine_logs", {"user_id": g.current_user["id"]}, order_by="taken_at", desc=True, limit=50, access_token=g.access_token)
    meds = Database.select("medicines", {"user_id": g.current_user["id"]}, access_token=g.access_token)
    med_map = {m["id"]: m["name"] for m in meds}
    for log in logs:
        log["medicine_name"] = med_map.get(log["medicine_id"], "Medicine")
    return jsonify({"logs": logs})


@app.get("/api/pharmacy/pharmacies")
@require_auth
def list_pharmacies():
    items = Database.select("pharmacies", {"user_id": g.current_user["id"]}, order_by="created_at", desc=True, access_token=g.access_token)
    return jsonify({"pharmacies": items})


@app.post("/api/pharmacy/pharmacies")
@require_auth
def create_pharmacy():
    data = request.get_json(silent=True) or {}
    name = _clean_str(data.get("name"), 160)
    if not name:
        return jsonify({"error": "Pharmacy name is required."}), 400
    item = Database.insert(
        "pharmacies",
        {
            "user_id": g.current_user["id"],
            "name": name,
            "pharmacy_type": _clean_str(data.get("pharmacy_type", "Retail Pharmacy"), 80),
            "address": _clean_str(data.get("address"), 300),
            "district": _clean_str(data.get("district"), 100),
            "phone": _clean_str(data.get("phone"), 40),
            "timings": _clean_str(data.get("timings"), 120),
            "is_open_24x7": bool(data.get("is_open_24x7", False)),
        },
        access_token=g.access_token,
    )
    return jsonify({"pharmacy": item}), 201


@app.delete("/api/pharmacy/pharmacies/<pharm_id>")
@require_auth
def delete_pharmacy(pharm_id: str):
    Database.delete("pharmacies", {"id": pharm_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


# ---------------------------------------------------------------------------
# Appointments (shared by Dashboard, Rural, Elderly, Women's)
# ---------------------------------------------------------------------------
@app.get("/api/appointments")
@require_auth
def list_appointments():
    items = Database.select("appointments", {"user_id": g.current_user["id"]}, order_by="appointment_date", desc=False, access_token=g.access_token)
    return jsonify({"appointments": items})


@app.post("/api/appointments")
@require_auth
def create_appointment():
    data = request.get_json(silent=True) or {}
    doctor = _clean_str(data.get("doctor_name"), 140)
    appt_date = _clean_str(data.get("appointment_date"), 20)
    if not doctor:
        return jsonify({"error": "Doctor name is required."}), 400
    if not appt_date or not _valid_date_str(appt_date):
        return jsonify({"error": "Valid appointment date is required."}), 400

    appt = Database.insert(
        "appointments",
        {
            "user_id": g.current_user["id"],
            "doctor_name": doctor,
            "specialty": _clean_str(data.get("specialty"), 120),
            "facility": _clean_str(data.get("facility"), 180),
            "appointment_date": appt_date,
            "appointment_time": _clean_str(data.get("appointment_time", "10:00"), 20),
            "module_source": _clean_str(data.get("module_source", "general"), 40),
            "status": "upcoming",
            "notes": _clean_str(data.get("notes"), 400),
        },
        access_token=g.access_token,
    )
    Database.insert(
        "notifications",
        {
            "user_id": g.current_user["id"],
            "title": f"Appointment: {doctor}",
            "message": f"Scheduled on {appt_date} at {appt.get('appointment_time', '10:00')}.",
            "category": "appointment",
            "is_read": False,
            "due_at": appt_date,
        },
        access_token=g.access_token,
    )
    return jsonify({"appointment": appt}), 201


@app.put("/api/appointments/<appt_id>")
@require_auth
def update_appointment(appt_id: str):
    data = request.get_json(silent=True) or {}
    status = _clean_str(data.get("status"), 20)
    if status not in {"upcoming", "completed", "cancelled"}:
        return jsonify({"error": "Invalid appointment status."}), 400
    updated = Database.update("appointments", {"id": appt_id, "user_id": g.current_user["id"]}, {"status": status}, access_token=g.access_token)
    if not updated:
        return jsonify({"error": "Appointment not found."}), 404
    return jsonify({"appointment": updated})


@app.delete("/api/appointments/<appt_id>")
@require_auth
def delete_appointment(appt_id: str):
    Database.delete("appointments", {"id": appt_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


# ---------------------------------------------------------------------------
# Module D: Elderly Care
# ---------------------------------------------------------------------------
@app.get("/api/elderly/checkins")
@require_auth
def list_checkins():
    items = Database.select("elderly_checkins", {"user_id": g.current_user["id"]}, order_by="checkin_date", desc=True, access_token=g.access_token)
    return jsonify({"checkins": items})


@app.post("/api/elderly/checkins")
@require_auth
def create_checkin():
    data = request.get_json(silent=True) or {}
    checkin_date = _clean_str(data.get("checkin_date"), 20) or date.today().isoformat()
    if not _valid_date_str(checkin_date):
        return jsonify({"error": "Invalid check-in date."}), 400
    mood = _clean_str(data.get("mood", "good"), 20)
    if mood not in {"good", "okay", "unwell"}:
        mood = "good"

    def _opt_num(key, caster):
        v = data.get(key)
        if v in (None, ""):
            return None
        return caster(v)

    try:
        energy = max(1, min(5, int(data.get("energy_level", 3))))
        pain = max(0, min(10, int(data.get("pain_level", 0))))
        record = {
            "user_id": g.current_user["id"],
            "checkin_date": checkin_date,
            "mood": mood,
            "energy_level": energy,
            "sleep_hours": _opt_num("sleep_hours", float),
            "water_glasses": _opt_num("water_glasses", int),
            "systolic_bp": _opt_num("systolic_bp", int),
            "diastolic_bp": _opt_num("diastolic_bp", int),
            "blood_sugar": _opt_num("blood_sugar", float),
            "pain_level": pain,
            "notes": _clean_str(data.get("notes"), 400),
        }
    except ValueError:
        return jsonify({"error": "Please enter valid numeric values for wellness metrics."}), 400

    created = Database.insert("elderly_checkins", record, access_token=g.access_token)
    return jsonify({"checkin": created}), 201


@app.delete("/api/elderly/checkins/<checkin_id>")
@require_auth
def delete_checkin(checkin_id: str):
    Database.delete("elderly_checkins", {"id": checkin_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


@app.get("/api/elderly/caregivers")
@require_auth
def list_caregivers():
    items = Database.select("caregivers", {"user_id": g.current_user["id"]}, order_by="created_at", desc=True, access_token=g.access_token)
    return jsonify({"caregivers": items})


@app.post("/api/elderly/caregivers")
@require_auth
def create_caregiver():
    data = request.get_json(silent=True) or {}
    name = _clean_str(data.get("name"), 120)
    phone = _clean_str(data.get("phone"), 40)
    if not name or not phone:
        return jsonify({"error": "Caregiver name and phone number are required."}), 400
    created = Database.insert(
        "caregivers",
        {
            "user_id": g.current_user["id"],
            "name": name,
            "relationship": _clean_str(data.get("relationship"), 80),
            "phone": phone,
            "email": _clean_str(data.get("email"), 140),
            "is_emergency_primary": bool(data.get("is_emergency_primary", False)),
            "notes": _clean_str(data.get("notes"), 300),
        },
        access_token=g.access_token,
    )
    return jsonify({"caregiver": created}), 201


@app.delete("/api/elderly/caregivers/<caregiver_id>")
@require_auth
def delete_caregiver(caregiver_id: str):
    Database.delete("caregivers", {"id": caregiver_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


# ---------------------------------------------------------------------------
# Module E: Medical AI Assistant
# ---------------------------------------------------------------------------
@app.get("/api/ai/messages")
@require_auth
def list_ai_messages():
    msgs = Database.select("ai_messages", {"user_id": g.current_user["id"]}, order_by="created_at", desc=False, access_token=g.access_token)
    return jsonify({
        "messages": msgs,
        "engine": "gemini-llm" if Config.GEMINI_API_KEY else "python-tfidf-nlp",
    })


@app.post("/api/ai/chat")
@require_auth
def ai_chat():
    data = request.get_json(silent=True) or {}
    message = _clean_str(data.get("message"), 1500)
    language = _clean_str(data.get("language", "en"), 10)
    if not message:
        return jsonify({"error": "Please enter a health question."}), 400

    user_msg = Database.insert(
        "ai_messages",
        {
            "user_id": g.current_user["id"],
            "role": "user",
            "content": message,
            "language": language,
            "is_emergency": False,
        },
        access_token=g.access_token,
    )

    ai_out = generate_medical_response(message, language)
    assistant_msg = Database.insert(
        "ai_messages",
        {
            "user_id": g.current_user["id"],
            "role": "assistant",
            "content": ai_out["reply"],
            "language": language,
            "is_emergency": bool(ai_out["is_emergency"]),
        },
        access_token=g.access_token,
    )
    return jsonify({
        "user_message": user_msg,
        "assistant_message": assistant_msg,
        "meta": {
            "engine": ai_out["engine"],
            "topic": ai_out["topic"],
            "confidence": ai_out["confidence"],
            "is_emergency": ai_out["is_emergency"],
        },
    })


@app.delete("/api/ai/messages")
@require_auth
def clear_ai_messages():
    Database.delete("ai_messages", {"user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"cleared": True})


# ---------------------------------------------------------------------------
# Module F: Lab Report Scanner (OCR)
# ---------------------------------------------------------------------------
@app.get("/api/lab-reports")
@require_auth
def list_lab_reports():
    reports = Database.select("lab_reports", {"user_id": g.current_user["id"]}, order_by="report_date", desc=True, access_token=g.access_token)
    return jsonify({"reports": reports, "ocr": ocr_capabilities()})


@app.post("/api/lab-reports")
@require_auth
def upload_lab_report():
    uid = g.current_user["id"]
    tok = g.access_token

    file_storage = request.files.get("file")
    manual_text = _clean_str(request.form.get("manual_text"), 25000)
    report_title = _clean_str(request.form.get("report_title"), 180)
    lab_name = _clean_str(request.form.get("lab_name"), 140)
    report_date = _clean_str(request.form.get("report_date"), 20) or date.today().isoformat()

    if not _valid_date_str(report_date):
        return jsonify({"error": "Invalid report date (use YYYY-MM-DD)."}), 400
    if not file_storage and not manual_text:
        return jsonify({"error": "Please upload a PDF/PNG/JPG report file or paste report text."}), 400

    saved_meta = {
        "file_name": "pasted-text.txt",
        "file_mime": "text/plain",
        "file_size": len(manual_text.encode("utf-8")),
        "stored_path": "",
    }
    raw_text = manual_text
    ocr_method = "manual-text-entry"
    warning = None

    if file_storage and file_storage.filename:
        if not _allowed_ext(file_storage.filename, Config.ALLOWED_REPORT_EXTENSIONS):
            return jsonify({"error": "Only PDF, JPG, JPEG, and PNG files are accepted for lab reports."}), 400
        saved = _save_user_file(uid, file_storage)
        saved_meta = {k: saved[k] for k in ("file_name", "file_mime", "file_size", "stored_path")}
        extracted, method, warn = extract_text_from_file(saved["bytes"], saved["file_name"])
        raw_text = extracted or manual_text
        ocr_method = method if extracted else ("manual-text-entry" if manual_text else method)
        warning = warn

    parsed_results = parse_lab_text(raw_text) if raw_text else []
    summary, abnormal_count = generate_summary(parsed_results)

    report = Database.insert(
        "lab_reports",
        {
            "user_id": uid,
            "report_title": report_title or saved_meta["file_name"],
            "lab_name": lab_name,
            "report_date": report_date,
            "file_name": saved_meta["file_name"],
            "file_mime": saved_meta["file_mime"],
            "file_size": saved_meta["file_size"],
            "stored_path": saved_meta["stored_path"],
            "ocr_method": ocr_method,
            "raw_text": raw_text[:20000],
            "summary": summary,
            "abnormal_count": abnormal_count,
            "total_tests": len(parsed_results),
        },
        access_token=tok,
    )

    saved_results = []
    for item in parsed_results:
        row = Database.insert(
            "lab_results",
            {
                "report_id": report["id"],
                "user_id": uid,
                **item,
            },
            access_token=tok,
        )
        saved_results.append(row)

    return jsonify({"report": report, "results": saved_results, "warning": warning}), 201


@app.get("/api/lab-reports/<report_id>")
@require_auth
def get_lab_report(report_id: str):
    report = Database.select_one("lab_reports", {"id": report_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    if not report:
        return jsonify({"error": "Report not found."}), 404
    results = Database.select("lab_results", {"report_id": report_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"report": report, "results": results})


@app.post("/api/lab-reports/<report_id>/reparse")
@require_auth
def reparse_lab_report(report_id: str):
    uid = g.current_user["id"]
    tok = g.access_token
    report = Database.select_one("lab_reports", {"id": report_id, "user_id": uid}, access_token=tok)
    if not report:
        return jsonify({"error": "Report not found."}), 404
    data = request.get_json(silent=True) or {}
    raw_text = _clean_str(data.get("raw_text"), 25000)
    if not raw_text:
        return jsonify({"error": "Please provide extracted text to parse."}), 400

    parsed = parse_lab_text(raw_text)
    summary, abnormal_count = generate_summary(parsed)
    Database.delete("lab_results", {"report_id": report_id, "user_id": uid}, access_token=tok)
    saved_results = []
    for item in parsed:
        saved_results.append(Database.insert("lab_results", {"report_id": report_id, "user_id": uid, **item}, access_token=tok))

    updated = Database.update(
        "lab_reports",
        {"id": report_id, "user_id": uid},
        {
            "raw_text": raw_text,
            "summary": summary,
            "abnormal_count": abnormal_count,
            "total_tests": len(parsed),
            "ocr_method": "verified-manual-text",
        },
        access_token=tok,
    )
    return jsonify({"report": updated, "results": saved_results})


@app.get("/api/lab-reports/<report_id>/file")
@require_auth
def download_lab_report(report_id: str):
    report = Database.select_one("lab_reports", {"id": report_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    if not report:
        return jsonify({"error": "Report not found."}), 404
    try:
        target = _resolve_safe_upload(report.get("stored_path", ""), g.current_user["id"])
        return send_file(target, as_attachment=True, download_name=report.get("file_name") or target.name)
    except FileNotFoundError:
        return jsonify({"error": "No downloadable file attached to this report."}), 404


@app.delete("/api/lab-reports/<report_id>")
@require_auth
def delete_lab_report(report_id: str):
    uid = g.current_user["id"]
    report = Database.select_one("lab_reports", {"id": report_id, "user_id": uid}, access_token=g.access_token)
    if report and report.get("stored_path"):
        _remove_file_quietly(report["stored_path"], uid)
    Database.delete("lab_reports", {"id": report_id, "user_id": uid}, access_token=g.access_token)
    return jsonify({"deleted": True})


@app.get("/api/lab-reports/compare")
@require_auth
def compare_lab_results():
    uid = g.current_user["id"]
    tok = g.access_token
    reports = Database.select("lab_reports", {"user_id": uid}, order_by="report_date", desc=False, access_token=tok)
    report_dates = {r["id"]: r["report_date"] for r in reports}
    report_titles = {r["id"]: r["report_title"] for r in reports}

    all_results = Database.select("lab_results", {"user_id": uid}, access_token=tok)
    grouped: Dict[str, List[Dict[str, Any]]] = {}
    for res in all_results:
        if res.get("value_numeric") is None:
            continue
        key = res["test_name"].strip().lower()
        grouped.setdefault(key, []).append({
            "test_name": res["test_name"],
            "value": res["value_numeric"],
            "unit": res.get("unit", ""),
            "status": res.get("status", "unknown"),
            "reference_range": res.get("reference_range", ""),
            "report_date": report_dates.get(res["report_id"], ""),
            "report_title": report_titles.get(res["report_id"], ""),
        })

    series = []
    for _key, points in grouped.items():
        if len(points) >= 1:
            points_sorted = sorted(points, key=lambda p: p["report_date"])
            series.append({
                "test_name": points_sorted[0]["test_name"],
                "unit": points_sorted[0]["unit"],
                "points": points_sorted,
            })
    series.sort(key=lambda s: len(s["points"]), reverse=True)
    return jsonify({"series": series})


# ---------------------------------------------------------------------------
# Module G: Disease & Symptom Tracker
# ---------------------------------------------------------------------------
@app.get("/api/symptoms/catalog")
@require_auth
def get_symptom_catalog():
    q = _clean_str(request.args.get("q"), 100).lower()
    if not q:
        return jsonify({"symptoms": SYMPTOM_CATALOG})
    filtered = [s for s in SYMPTOM_CATALOG if q in (s["name"] + " " + s["body_area"]).lower()]
    return jsonify({"symptoms": filtered})


@app.get("/api/symptoms/logs")
@require_auth
def list_symptom_logs():
    logs = Database.select("symptom_logs", {"user_id": g.current_user["id"]}, order_by="observed_date", desc=True, access_token=g.access_token)
    return jsonify({"logs": logs})


@app.post("/api/symptoms/logs")
@require_auth
def create_symptom_log():
    data = request.get_json(silent=True) or {}
    symptom_name = _clean_str(data.get("symptom_name"), 140)
    if not symptom_name:
        return jsonify({"error": "Symptom name is required."}), 400
    observed_date = _clean_str(data.get("observed_date"), 20) or date.today().isoformat()
    if not _valid_date_str(observed_date):
        return jsonify({"error": "Invalid observed date."}), 400
    try:
        severity = max(1, min(10, int(data.get("severity", 3))))
        duration_days = max(0.1, min(3650.0, float(data.get("duration_days", 1))))
    except ValueError:
        return jsonify({"error": "Severity and duration must be valid numbers."}), 400

    match = next((s for s in SYMPTOM_CATALOG if s["name"].lower() == symptom_name.lower()), None)
    if match:
        guidance = (
            f"Possible general causes (not a diagnosis): {', '.join(match['possible_causes'])}. "
            f"When to consult a doctor: {match['when_to_see_doctor']}"
        )
        body_area = match["body_area"]
    else:
        guidance = (
            "General guidance: Track how this symptom changes over time and share this log with a qualified doctor. "
            "Seek urgent medical care if symptoms are severe, sudden, or accompanied by breathing difficulty, chest pain, or confusion."
        )
        body_area = _clean_str(data.get("body_area", "General"), 60)

    created = Database.insert(
        "symptom_logs",
        {
            "user_id": g.current_user["id"],
            "symptom_name": symptom_name,
            "body_area": body_area,
            "severity": severity,
            "duration_days": duration_days,
            "observed_date": observed_date,
            "triggers": _clean_str(data.get("triggers"), 240),
            "notes": _clean_str(data.get("notes"), 500),
            "possible_guidance": guidance,
        },
        access_token=g.access_token,
    )
    return jsonify({"log": created, "reference": match}), 201


@app.delete("/api/symptoms/logs/<log_id>")
@require_auth
def delete_symptom_log(log_id: str):
    Database.delete("symptom_logs", {"id": log_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    return jsonify({"deleted": True})


@app.get("/api/symptoms/trends")
@require_auth
def get_symptom_trends():
    logs = Database.select("symptom_logs", {"user_id": g.current_user["id"]}, order_by="observed_date", desc=False, access_token=g.access_token)
    by_date: Dict[str, List[int]] = {}
    by_symptom: Dict[str, int] = {}
    for l in logs:
        d = l.get("observed_date", "")
        by_date.setdefault(d, []).append(int(l.get("severity", 0)))
        name = l.get("symptom_name", "Other")
        by_symptom[name] = by_symptom.get(name, 0) + 1

    timeline = [
        {"date": d, "avg_severity": round(sum(vals) / len(vals), 2), "count": len(vals)}
        for d, vals in sorted(by_date.items())
    ]
    frequency = sorted(
        [{"symptom": k, "count": v} for k, v in by_symptom.items()],
        key=lambda x: x["count"],
        reverse=True,
    )
    return jsonify({"timeline": timeline, "frequency": frequency})


# ---------------------------------------------------------------------------
# My Health Records (including Prescriptions & Private Women's Records)
# ---------------------------------------------------------------------------
@app.get("/api/records")
@require_auth
def list_records():
    category = _clean_str(request.args.get("category"), 40)
    filters: Dict[str, Any] = {"user_id": g.current_user["id"]}
    if category and category != "all":
        filters["category"] = category
    records = Database.select("health_records", filters, order_by="record_date", desc=True, access_token=g.access_token)
    return jsonify({"records": records})


@app.post("/api/records")
@require_auth
def create_record():
    uid = g.current_user["id"]
    if request.content_type and "multipart/form-data" in request.content_type:
        title = _clean_str(request.form.get("title"), 180)
        category = _clean_str(request.form.get("category", "general"), 40)
        record_date = _clean_str(request.form.get("record_date"), 20) or date.today().isoformat()
        provider = _clean_str(request.form.get("provider"), 140)
        notes = _clean_str(request.form.get("notes"), 800)
        is_private = request.form.get("is_private", "true").lower() != "false"
        file_storage = request.files.get("file")
    else:
        data = request.get_json(silent=True) or {}
        title = _clean_str(data.get("title"), 180)
        category = _clean_str(data.get("category", "general"), 40)
        record_date = _clean_str(data.get("record_date"), 20) or date.today().isoformat()
        provider = _clean_str(data.get("provider"), 140)
        notes = _clean_str(data.get("notes"), 800)
        is_private = bool(data.get("is_private", True))
        file_storage = None

    if not title:
        return jsonify({"error": "Record title is required."}), 400
    if not _valid_date_str(record_date):
        return jsonify({"error": "Invalid record date."}), 400
    if category not in {"general", "womens_health", "prescription", "lab_report", "elderly_care", "vaccination"}:
        category = "general"

    file_meta = {"file_name": "", "file_mime": "", "file_size": 0, "stored_path": ""}
    if file_storage and file_storage.filename:
        if not _allowed_ext(file_storage.filename, Config.ALLOWED_RECORD_EXTENSIONS):
            return jsonify({"error": "Allowed file types: PDF, PNG, JPG, JPEG, TXT."}), 400
        saved = _save_user_file(uid, file_storage)
        file_meta = {k: saved[k] for k in ("file_name", "file_mime", "file_size", "stored_path")}

    record = Database.insert(
        "health_records",
        {
            "user_id": uid,
            "title": title,
            "category": category,
            "record_date": record_date,
            "provider": provider,
            "notes": notes,
            "is_private": is_private,
            **file_meta,
        },
        access_token=g.access_token,
    )
    return jsonify({"record": record}), 201


@app.get("/api/records/<record_id>/file")
@require_auth
def download_record_file(record_id: str):
    rec = Database.select_one("health_records", {"id": record_id, "user_id": g.current_user["id"]}, access_token=g.access_token)
    if not rec:
        return jsonify({"error": "Record not found."}), 404
    try:
        target = _resolve_safe_upload(rec.get("stored_path", ""), g.current_user["id"])
        return send_file(target, as_attachment=True, download_name=rec.get("file_name") or target.name)
    except FileNotFoundError:
        return jsonify({"error": "No file attached to this record."}), 404


@app.delete("/api/records/<record_id>")
@require_auth
def delete_record(record_id: str):
    uid = g.current_user["id"]
    rec = Database.select_one("health_records", {"id": record_id, "user_id": uid}, access_token=g.access_token)
    if rec and rec.get("stored_path"):
        _remove_file_quietly(rec["stored_path"], uid)
    Database.delete("health_records", {"id": record_id, "user_id": uid}, access_token=g.access_token)
    return jsonify({"deleted": True})


if __name__ == "__main__":
    is_prod = Config.FLASK_ENV == "production"
    host = "0.0.0.0" if (is_prod or os.getenv("PORT")) else "127.0.0.1"
    print(f"Starting MediCare360 API on http://{host}:{Config.FLASK_PORT} (db={Database.mode()})")
    app.run(host=host, port=Config.FLASK_PORT, debug=not is_prod)
