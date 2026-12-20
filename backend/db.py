import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import requests
from config import Config


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


SQLITE_SCHEMA = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  date_of_birth TEXT DEFAULT '',
  gender TEXT DEFAULT '',
  blood_group TEXT DEFAULT '',
  location TEXT DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'en',
  font_scale TEXT NOT NULL DEFAULT 'normal',
  low_bandwidth_mode INTEGER NOT NULL DEFAULT 0,
  allergies TEXT DEFAULT '',
  chronic_conditions TEXT DEFAULT '',
  emergency_contact_name TEXT DEFAULT '',
  emergency_contact_phone TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS health_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  record_date TEXT NOT NULL,
  provider TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  file_name TEXT DEFAULT '',
  file_mime TEXT DEFAULT '',
  file_size INTEGER DEFAULT 0,
  stored_path TEXT DEFAULT '',
  is_private INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS menstrual_cycles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT DEFAULT '',
  flow_intensity TEXT NOT NULL DEFAULT 'medium',
  symptoms TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dosage TEXT NOT NULL DEFAULT '',
  frequency TEXT NOT NULL DEFAULT 'once_daily',
  schedule_times TEXT NOT NULL DEFAULT '08:00',
  start_date TEXT NOT NULL,
  end_date TEXT DEFAULT '',
  prescribed_by TEXT DEFAULT '',
  refill_date TEXT DEFAULT '',
  remaining_quantity INTEGER,
  instructions TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  is_elderly_priority INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS medicine_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  medicine_id TEXT NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  taken_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'taken',
  notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_name TEXT NOT NULL,
  specialty TEXT DEFAULT '',
  facility TEXT DEFAULT '',
  appointment_date TEXT NOT NULL,
  appointment_time TEXT NOT NULL DEFAULT '10:00',
  module_source TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'upcoming',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS elderly_checkins (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  checkin_date TEXT NOT NULL,
  mood TEXT NOT NULL DEFAULT 'good',
  energy_level INTEGER NOT NULL DEFAULT 3,
  sleep_hours REAL,
  water_glasses INTEGER,
  systolic_bp INTEGER,
  diastolic_bp INTEGER,
  blood_sugar REAL,
  pain_level INTEGER DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS caregivers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  is_emergency_primary INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS symptom_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symptom_name TEXT NOT NULL,
  body_area TEXT DEFAULT 'General',
  severity INTEGER NOT NULL DEFAULT 3,
  duration_days REAL NOT NULL DEFAULT 1,
  observed_date TEXT NOT NULL,
  triggers TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  possible_guidance TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lab_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_title TEXT NOT NULL,
  lab_name TEXT DEFAULT '',
  report_date TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_mime TEXT DEFAULT '',
  file_size INTEGER DEFAULT 0,
  stored_path TEXT DEFAULT '',
  ocr_method TEXT DEFAULT '',
  raw_text TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  abnormal_count INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lab_results (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES lab_reports(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  value_text TEXT NOT NULL,
  value_numeric REAL,
  unit TEXT DEFAULT '',
  reference_range TEXT DEFAULT '',
  ref_low REAL,
  ref_high REAL,
  status TEXT NOT NULL DEFAULT 'normal',
  explanation TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  is_emergency INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  is_read INTEGER NOT NULL DEFAULT 0,
  due_at TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS healthcare_centres (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  centre_type TEXT NOT NULL DEFAULT 'PHC',
  district TEXT DEFAULT '',
  state TEXT DEFAULT '',
  address TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  services TEXT DEFAULT '',
  timings TEXT DEFAULT '',
  is_verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pharmacies (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  pharmacy_type TEXT NOT NULL DEFAULT 'Retail Pharmacy',
  address TEXT DEFAULT '',
  district TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  timings TEXT DEFAULT '',
  is_open_24x7 INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_records_user ON health_records(user_id, record_date DESC);
CREATE INDEX IF NOT EXISTS idx_cycles_user ON menstrual_cycles(user_id, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_medicines_user ON medicines(user_id, status);
CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(user_id, appointment_date ASC);
CREATE INDEX IF NOT EXISTS idx_symptoms_user ON symptom_logs(user_id, observed_date DESC);
CREATE INDEX IF NOT EXISTS idx_reports_user ON lab_reports(user_id, report_date DESC);
CREATE INDEX IF NOT EXISTS idx_lab_results_report ON lab_results(report_id);
CREATE INDEX IF NOT EXISTS idx_ai_user ON ai_messages(user_id, created_at ASC);
"""


def get_sqlite_conn() -> sqlite3.Connection:
    Config.ensure_dirs()
    conn = sqlite3.connect(str(Config.SQLITE_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    """Initializes the local SQLite database schema if running in local mode."""
    Config.ensure_dirs()
    if not Config.supabase_enabled():
        conn = get_sqlite_conn()
        try:
            conn.executescript(SQLITE_SCHEMA)
            conn.commit()
        finally:
            conn.close()


BOOL_COLUMNS = {
    "low_bandwidth_mode",
    "is_private",
    "is_elderly_priority",
    "is_emergency_primary",
    "is_emergency",
    "is_read",
    "is_verified",
    "is_open_24x7",
}


def _normalize_row(row: Optional[sqlite3.Row]) -> Optional[Dict[str, Any]]:
    if row is None:
        return None
    data = dict(row)
    for key in list(data.keys()):
        if key in BOOL_COLUMNS and data[key] is not None:
            data[key] = bool(data[key])
    return data


def _supabase_headers(access_token: Optional[str] = None, use_service: bool = False) -> Dict[str, str]:
    api_key = Config.SUPABASE_SERVICE_ROLE_KEY if (use_service and Config.SUPABASE_SERVICE_ROLE_KEY) else Config.SUPABASE_ANON_KEY
    token = access_token or api_key
    return {
        "apikey": api_key,
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }


class Database:
    """Unified database adapter supporting Supabase PostgREST or local SQLite."""

    @staticmethod
    def mode() -> str:
        return "supabase" if Config.supabase_enabled() else "sqlite"

    @staticmethod
    def select(
        table: str,
        filters: Optional[Dict[str, Any]] = None,
        order_by: Optional[str] = None,
        desc: bool = False,
        limit: Optional[int] = None,
        access_token: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        filters = filters or {}
        if Config.supabase_enabled():
            params: Dict[str, str] = {"select": "*"}
            for k, v in filters.items():
                params[k] = f"eq.{v}"
            if order_by:
                params["order"] = f"{order_by}.{'desc' if desc else 'asc'}"
            if limit:
                params["limit"] = str(limit)
            resp = requests.get(
                f"{Config.SUPABASE_URL}/rest/v1/{table}",
                headers=_supabase_headers(access_token),
                params=params,
                timeout=15,
            )
            resp.raise_for_status()
            return resp.json()

        actual_table = "users" if table == "profiles" else table
        clauses = []
        values = []
        for k, v in filters.items():
            clauses.append(f"{k} = ?")
            values.append(int(v) if isinstance(v, bool) else v)
        sql = f"SELECT * FROM {actual_table}"
        if clauses:
            sql += " WHERE " + " AND ".join(clauses)
        if order_by:
            sql += f" ORDER BY {order_by} {'DESC' if desc else 'ASC'}"
        if limit:
            sql += f" LIMIT {int(limit)}"
        conn = get_sqlite_conn()
        try:
            rows = conn.execute(sql, values).fetchall()
            return [_normalize_row(r) for r in rows if r is not None]
        finally:
            conn.close()

    @staticmethod
    def select_one(
        table: str,
        filters: Dict[str, Any],
        access_token: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        rows = Database.select(table, filters=filters, limit=1, access_token=access_token)
        return rows[0] if rows else None

    @staticmethod
    def insert(
        table: str,
        data: Dict[str, Any],
        access_token: Optional[str] = None,
    ) -> Dict[str, Any]:
        payload = dict(data)
        if Config.supabase_enabled():
            resp = requests.post(
                f"{Config.SUPABASE_URL}/rest/v1/{table}",
                headers=_supabase_headers(access_token),
                json=payload,
                timeout=15,
            )
            resp.raise_for_status()
            rows = resp.json()
            return rows[0] if isinstance(rows, list) and rows else payload

        actual_table = "users" if table == "profiles" else table
        if "id" not in payload or not payload["id"]:
            payload["id"] = new_id()
        if "created_at" not in payload and actual_table not in {"medicine_logs"}:
            payload["created_at"] = utc_now_iso()
        if actual_table == "users" and "updated_at" not in payload:
            payload["updated_at"] = utc_now_iso()

        cols = list(payload.keys())
        placeholders = ", ".join(["?"] * len(cols))
        values = [int(payload[c]) if isinstance(payload[c], bool) else payload[c] for c in cols]
        sql = f"INSERT INTO {actual_table} ({', '.join(cols)}) VALUES ({placeholders})"
        conn = get_sqlite_conn()
        try:
            conn.execute(sql, values)
            conn.commit()
            row = conn.execute(f"SELECT * FROM {actual_table} WHERE id = ?", (payload["id"],)).fetchone()
            return _normalize_row(row) or payload
        finally:
            conn.close()

    @staticmethod
    def update(
        table: str,
        filters: Dict[str, Any],
        data: Dict[str, Any],
        access_token: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        payload = dict(data)
        if Config.supabase_enabled():
            params = {k: f"eq.{v}" for k, v in filters.items()}
            resp = requests.patch(
                f"{Config.SUPABASE_URL}/rest/v1/{table}",
                headers=_supabase_headers(access_token),
                params=params,
                json=payload,
                timeout=15,
            )
            resp.raise_for_status()
            rows = resp.json()
            return rows[0] if isinstance(rows, list) and rows else None

        actual_table = "users" if table == "profiles" else table
        if actual_table == "users":
            payload["updated_at"] = utc_now_iso()
        set_clauses = [f"{k} = ?" for k in payload.keys()]
        set_values = [int(v) if isinstance(v, bool) else v for v in payload.values()]
        where_clauses = [f"{k} = ?" for k in filters.keys()]
        where_values = [int(v) if isinstance(v, bool) else v for v in filters.values()]
        sql = f"UPDATE {actual_table} SET {', '.join(set_clauses)} WHERE {' AND '.join(where_clauses)}"
        conn = get_sqlite_conn()
        try:
            conn.execute(sql, set_values + where_values)
            conn.commit()
            row = conn.execute(
                f"SELECT * FROM {actual_table} WHERE {' AND '.join(where_clauses)}",
                where_values,
            ).fetchone()
            return _normalize_row(row)
        finally:
            conn.close()

    @staticmethod
    def delete(
        table: str,
        filters: Dict[str, Any],
        access_token: Optional[str] = None,
    ) -> bool:
        if Config.supabase_enabled():
            params = {k: f"eq.{v}" for k, v in filters.items()}
            resp = requests.delete(
                f"{Config.SUPABASE_URL}/rest/v1/{table}",
                headers=_supabase_headers(access_token),
                params=params,
                timeout=15,
            )
            resp.raise_for_status()
            return True

        actual_table = "users" if table == "profiles" else table
        where_clauses = [f"{k} = ?" for k in filters.keys()]
        where_values = [int(v) if isinstance(v, bool) else v for v in filters.values()]
        sql = f"DELETE FROM {actual_table} WHERE {' AND '.join(where_clauses)}"
        conn = get_sqlite_conn()
        try:
            cur = conn.execute(sql, where_values)
            conn.commit()
            return cur.rowcount > 0
        finally:
            conn.close()
