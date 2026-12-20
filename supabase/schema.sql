-- MediCare360 Supabase PostgreSQL Schema
-- Run this script in your Supabase SQL Editor to enable full cloud database & RLS security.

create extension if not exists "pgcrypto";

-- 1. User Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text default '',
  date_of_birth date,
  gender text default '',
  blood_group text default '',
  location text default '',
  preferred_language text not null default 'en',
  font_scale text not null default 'normal',
  low_bandwidth_mode boolean not null default false,
  allergies text default '',
  chronic_conditions text default '',
  emergency_contact_name text default '',
  emergency_contact_phone text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Personal Health Records (shared across modules + My Health Records)
create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'general', -- general, womens_health, prescription, lab_report, elderly_care, vaccination
  record_date date not null default current_date,
  provider text default '',
  notes text default '',
  file_name text default '',
  file_mime text default '',
  file_size integer default 0,
  stored_path text default '',
  is_private boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Women's Healthcare: Menstrual Cycles
create table if not exists public.menstrual_cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  end_date date,
  flow_intensity text not null default 'medium', -- light, medium, heavy, spotting
  symptoms text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

-- 4. Medicine & Pharmacy: Active / Historical Medicines
create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  dosage text not null default '',
  frequency text not null default 'once_daily',
  schedule_times text not null default '08:00',
  start_date date not null default current_date,
  end_date date,
  prescribed_by text default '',
  refill_date date,
  remaining_quantity integer,
  instructions text default '',
  status text not null default 'active', -- active, completed, paused
  is_elderly_priority boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Medicine Intake Logs
create table if not exists public.medicine_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  taken_at timestamptz not null default now(),
  status text not null default 'taken', -- taken, skipped, delayed
  notes text default ''
);

-- 6. Appointments
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  doctor_name text not null,
  specialty text default '',
  facility text default '',
  appointment_date date not null,
  appointment_time text not null default '10:00',
  module_source text not null default 'general', -- general, rural, elderly, womens_health
  status text not null default 'upcoming', -- upcoming, completed, cancelled
  notes text default '',
  created_at timestamptz not null default now()
);

-- 7. Elderly Care: Daily Wellness Check-ins
create table if not exists public.elderly_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null default current_date,
  mood text not null default 'good', -- good, okay, unwell
  energy_level integer not null default 3 check (energy_level between 1 and 5),
  sleep_hours numeric(4,1),
  water_glasses integer,
  systolic_bp integer,
  diastolic_bp integer,
  blood_sugar numeric(6,1),
  pain_level integer default 0 check (pain_level between 0 and 10),
  notes text default '',
  created_at timestamptz not null default now()
);

-- 8. Elderly Care: Family / Caregiver Contacts
create table if not exists public.caregivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  relationship text not null default '',
  phone text not null,
  email text default '',
  is_emergency_primary boolean not null default false,
  notes text default '',
  created_at timestamptz not null default now()
);

-- 9. Symptom Tracker Logs
create table if not exists public.symptom_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symptom_name text not null,
  body_area text default 'General',
  severity integer not null default 3 check (severity between 1 and 10),
  duration_days numeric(5,1) not null default 1,
  observed_date date not null default current_date,
  triggers text default '',
  notes text default '',
  possible_guidance text default '',
  created_at timestamptz not null default now()
);

-- 10. Lab Reports (OCR extracted)
create table if not exists public.lab_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  report_title text not null,
  lab_name text default '',
  report_date date not null default current_date,
  file_name text not null,
  file_mime text default '',
  file_size integer default 0,
  stored_path text default '',
  ocr_method text default '',
  raw_text text default '',
  summary text default '',
  abnormal_count integer not null default 0,
  total_tests integer not null default 0,
  created_at timestamptz not null default now()
);

-- 11. Parsed Lab Test Results
create table if not exists public.lab_results (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.lab_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  test_name text not null,
  value_text text not null,
  value_numeric numeric(12,4),
  unit text default '',
  reference_range text default '',
  ref_low numeric(12,4),
  ref_high numeric(12,4),
  status text not null default 'normal', -- low, normal, high, unknown
  explanation text default '',
  created_at timestamptz not null default now()
);

-- 12. Medical AI Conversations
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  language text not null default 'en',
  is_emergency boolean not null default false,
  created_at timestamptz not null default now()
);

-- 13. Notifications & Reminders
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'general',
  is_read boolean not null default false,
  due_at timestamptz,
  created_at timestamptz not null default now()
);

-- 14. User-Saved Rural Healthcare Centres
create table if not exists public.healthcare_centres (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  centre_type text not null default 'PHC', -- PHC, CHC, District Hospital, Clinic, Maternity Centre
  district text default '',
  state text default '',
  address text default '',
  phone text default '',
  services text default '',
  timings text default '',
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- 15. User-Saved Pharmacies
create table if not exists public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  pharmacy_type text not null default 'Retail Pharmacy', -- Jan Aushadhi, Hospital Pharmacy, Retail Pharmacy, 24x7 Pharmacy
  address text default '',
  district text default '',
  phone text default '',
  timings text default '',
  is_open_24x7 boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on all personal tables
alter table public.profiles enable row level security;
alter table public.health_records enable row level security;
alter table public.menstrual_cycles enable row level security;
alter table public.medicines enable row level security;
alter table public.medicine_logs enable row level security;
alter table public.appointments enable row level security;
alter table public.elderly_checkins enable row level security;
alter table public.caregivers enable row level security;
alter table public.symptom_logs enable row level security;
alter table public.lab_reports enable row level security;
alter table public.lab_results enable row level security;
alter table public.ai_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.healthcare_centres enable row level security;
alter table public.pharmacies enable row level security;

-- RLS Policies (strict per-user isolation; safe to re-run without deleting data)
drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users manage own health_records" on public.health_records;
create policy "Users manage own health_records" on public.health_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own menstrual_cycles" on public.menstrual_cycles;
create policy "Users manage own menstrual_cycles" on public.menstrual_cycles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own medicines" on public.medicines;
create policy "Users manage own medicines" on public.medicines
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own medicine_logs" on public.medicine_logs;
create policy "Users manage own medicine_logs" on public.medicine_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own appointments" on public.appointments;
create policy "Users manage own appointments" on public.appointments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own elderly_checkins" on public.elderly_checkins;
create policy "Users manage own elderly_checkins" on public.elderly_checkins
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own caregivers" on public.caregivers;
create policy "Users manage own caregivers" on public.caregivers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own symptom_logs" on public.symptom_logs;
create policy "Users manage own symptom_logs" on public.symptom_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own lab_reports" on public.lab_reports;
create policy "Users manage own lab_reports" on public.lab_reports
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own lab_results" on public.lab_results;
create policy "Users manage own lab_results" on public.lab_results
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own ai_messages" on public.ai_messages;
create policy "Users manage own ai_messages" on public.ai_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own notifications" on public.notifications;
create policy "Users manage own notifications" on public.notifications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users view own or public healthcare_centres" on public.healthcare_centres;
create policy "Users view own or public healthcare_centres" on public.healthcare_centres
  for select using (user_id is null or auth.uid() = user_id);
drop policy if exists "Users manage own healthcare_centres" on public.healthcare_centres;
create policy "Users manage own healthcare_centres" on public.healthcare_centres
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users update own healthcare_centres" on public.healthcare_centres;
create policy "Users update own healthcare_centres" on public.healthcare_centres
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own healthcare_centres" on public.healthcare_centres;
create policy "Users delete own healthcare_centres" on public.healthcare_centres
  for delete using (auth.uid() = user_id);

drop policy if exists "Users view own or public pharmacies" on public.pharmacies;
create policy "Users view own or public pharmacies" on public.pharmacies
  for select using (user_id is null or auth.uid() = user_id);
drop policy if exists "Users manage own pharmacies" on public.pharmacies;
create policy "Users manage own pharmacies" on public.pharmacies
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users update own pharmacies" on public.pharmacies;
create policy "Users update own pharmacies" on public.pharmacies
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own pharmacies" on public.pharmacies;
create policy "Users delete own pharmacies" on public.pharmacies
  for delete using (auth.uid() = user_id);

-- Performance indexes
create index if not exists idx_health_records_user on public.health_records(user_id, record_date desc);
create index if not exists idx_cycles_user on public.menstrual_cycles(user_id, start_date desc);
create index if not exists idx_medicines_user on public.medicines(user_id, status);
create index if not exists idx_appointments_user on public.appointments(user_id, appointment_date asc);
create index if not exists idx_symptoms_user on public.symptom_logs(user_id, observed_date desc);
create index if not exists idx_lab_reports_user on public.lab_reports(user_id, report_date desc);
create index if not exists idx_lab_results_report on public.lab_results(report_id);
create index if not exists idx_ai_messages_user on public.ai_messages(user_id, created_at asc);
