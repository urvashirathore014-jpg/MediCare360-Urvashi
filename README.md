# MediCare360 — AI-Powered Smart Healthcare Platform

MediCare360 is a calm, modern, responsive healthcare web application built as a full-stack **React + Python Flask + Supabase + OCR + Chart.js** platform. It unifies seven dedicated healthcare modules alongside personal health records, global search, reminders, multilingual accessibility, and low-bandwidth support.

## Highlights

- **Calm, Clinical Design System**: White, muted teal (`#2e6f73`), sage green (`#5c8a7b`), soft light blue, and subtle grey palette with responsive layouts for mobile, tablet, and desktop.
- **No Fake Patient Data**: New accounts start cleanly with thoughtful empty states. Only public educational guides, national helplines (`112`, `108`, `104`, `181`, `14416`, `1098`), and standard biomarker/medicine reference glossaries are bundled.
- **Dual-Mode Database Architecture**:
  - **Supabase PostgreSQL + Supabase Auth** (with Row Level Security via `supabase/schema.sql`) when configured in `backend/.env`.
  - **Local SQLite** (`backend/data/medicare360.db`) out of the box when Supabase keys are not yet set, with salted PBKDF2-SHA256 password hashing and HMAC-signed session tokens.
- **Seven Dedicated Healthcare Modules**:
  1. **Women's Healthcare** — Menstrual cycle tracking, period calendar with transparent cycle estimates, PCOS/PCOD & pregnancy wellness education, and private health records.
  2. **Rural Healthcare** — Saved local hospital/PHC/CHC directory, simple-language multilingual awareness guides (English, Hindi, Bengali, Tamil), appointments, national emergency helplines, and low-bandwidth mode toggle.
  3. **Medicine & Pharmacy** — Medicine reference & safety search, schedules, intake adherence logging, prescription upload, refill reminders, and local pharmacy directory (strictly non-prescriptive).
  4. **Elderly Care** — Larger text & simplified interface, daily medicine reminders, doctor appointment reminders, daily wellness check-ins (mood, energy, sleep, BP, blood sugar), one-tap emergency contacts, and family/caregiver directory.
  5. **Medical AI Assistant** — Conversational multilingual assistant powered by a pure-Python **TF-IDF + cosine similarity** NLP retrieval engine (with optional **Gemini API** upgrade via `.env`), emergency red-flag detection, and strict non-diagnostic disclaimers.
  6. **Lab Report Scanner** — Upload PDF, JPG, or PNG reports (or paste text). Uses `pypdf` for digital PDFs and `Pillow + pytesseract` for image OCR, parses test names/values/units/reference ranges, flags out-of-range values, explains terms in simple language, supports editable text re-parsing, and compares historical trends with **Chart.js**.
  7. **Disease & Symptom Tracker** — Searchable symptom catalog, duration & severity logging, daily observations, history table, **Chart.js** severity/frequency trend charts, possible general causes, and guidance on when to see a doctor.
- **Additional Core Pages**:
  - **Dashboard** with welcome header, real database KPIs, 7 equal-sized quick-access module cards, recent reports, medicine reminders, upcoming appointments, recent symptoms, and awareness updates.
  - **My Health Records** with category filtering, secure file upload/download, and privacy labels.
  - **Profile & Settings** with medical summary fields, emergency contact, language, accessible font scaling (`15px` / `17px` / `19px`), low-bandwidth toggle, and logout.

---

## Project Structure

```
MediCare360/
├── supabase/
│   └── schema.sql            # Full PostgreSQL schema + RLS policies for Supabase
├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   ├── app.py                # Flask REST API
│   ├── config.py             # Environment config
│   ├── db.py                 # Dual-mode Supabase REST / SQLite repository
│   ├── auth.py               # Supabase Auth & local salted PBKDF2 auth
│   ├── ocr_engine.py         # pypdf + Tesseract OCR & lab result parser
│   ├── ai_engine.py          # Python TF-IDF NLP engine (+ optional Gemini LLM)
│   └── reference_data.py     # Educational guides, helplines & glossaries
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── api/client.js
        ├── context/          # AuthContext & PreferencesContext
        ├── data/i18n.js      # English, Hindi, Bengali, Tamil UI labels
        ├── styles/           # tokens.css, layout.css, components.css
        ├── components/       # Layout, Sidebar, Topbar, EmptyState, Modal, etc.
        └── pages/            # All 10 pages + AuthPage
```

---

## Setup & Running Locally

### 1. Backend (Python Flask)

```powershell
cd MediCare360\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python app.py
```

The API runs at `http://127.0.0.1:5000`.

### 2. Frontend (React + Vite)

Install **Node.js LTS** if not already installed (`winget install OpenJS.NodeJS.LTS`), then run:

```powershell
cd MediCare360\frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests automatically to the Flask backend on port `5000`.

---

## Optional Integrations

### Connect Supabase Cloud
1. Create a Supabase project.
2. Open the **SQL Editor** and run `supabase/schema.sql`.
3. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` (and optionally `SUPABASE_SERVICE_ROLE_KEY`) to `backend/.env`.
4. Restart `python app.py`. The app will automatically switch from local SQLite to Supabase Cloud with RLS enabled.

### Enable Image OCR (Tesseract)
Digital PDF extraction works out of the box with `pypdf`. For scanned JPG/PNG lab reports:
1. Install Tesseract OCR on Windows (e.g., UB Mannheim installer).
2. Either add it to `PATH` or set `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe` in `backend/.env`.

### Enable Optional Gemini LLM for Medical AI
Set `GEMINI_API_KEY=...` in `backend/.env` to upgrade the built-in Python TF-IDF NLP assistant while retaining all emergency checks and non-diagnostic safety guardrails.

---

## Medical Safety & Privacy Disclaimers

- MediCare360 does **not** diagnose diseases, prescribe medicines, or alter prescribed dosages.
- Automated OCR extraction and interpretation of laboratory reports may contain errors and must always be verified with the original report and a qualified healthcare professional.
- Emergency symptoms require immediate medical attention (e.g., calling **108** or **112** in India).
