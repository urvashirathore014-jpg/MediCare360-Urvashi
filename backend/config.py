import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    BASE_DIR = BASE_DIR
    DATA_DIR = BASE_DIR / "data"
    UPLOAD_DIR = BASE_DIR / "uploads"
    SQLITE_PATH = DATA_DIR / "medicare360.db"

    SECRET_KEY = os.getenv("SECRET_KEY", "medicare360-dev-secret-change-in-production")
    FLASK_ENV = os.getenv("FLASK_ENV", "development").lower()
    FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    ALLOWED_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in FRONTEND_ORIGIN.split(",")
        if origin.strip()
    ]
    for _local_origin in ("http://localhost:5173", "http://127.0.0.1:5173"):
        if FLASK_ENV != "production" and _local_origin not in ALLOWED_ORIGINS:
            ALLOWED_ORIGINS.append(_local_origin)
    FLASK_PORT = int(os.getenv("PORT") or os.getenv("FLASK_PORT", "5000"))

    # Supabase settings
    SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
    SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
    SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

    @classmethod
    def supabase_enabled(cls) -> bool:
        return bool(cls.SUPABASE_URL and (cls.SUPABASE_ANON_KEY or cls.SUPABASE_SERVICE_ROLE_KEY))

    # OCR settings
    TESSERACT_CMD = os.getenv("TESSERACT_CMD", "")

    # Optional external AI
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

    # File upload limits & allowed extensions
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB
    ALLOWED_REPORT_EXTENSIONS = {"pdf", "png", "jpg", "jpeg"}
    ALLOWED_RECORD_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "txt"}

    @classmethod
    def ensure_dirs(cls) -> None:
        cls.DATA_DIR.mkdir(parents=True, exist_ok=True)
        cls.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
