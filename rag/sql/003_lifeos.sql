CREATE TABLE IF NOT EXISTS life_people (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL UNIQUE,
  relationship_to_ben TEXT,
  category TEXT,
  notes TEXT,
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.80,
  source_path TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS life_key_dates (
  id BIGSERIAL PRIMARY KEY,
  person_id BIGINT REFERENCES life_people(id) ON DELETE SET NULL,
  person_name_raw TEXT,
  event_type TEXT NOT NULL,
  event_date_text TEXT NOT NULL,
  is_exact BOOLEAN NOT NULL DEFAULT FALSE,
  location TEXT,
  notes TEXT,
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.80,
  source_path TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(person_name_raw, event_type, event_date_text)
);

CREATE TABLE IF NOT EXISTS life_preferences (
  id BIGSERIAL PRIMARY KEY,
  subject TEXT NOT NULL,
  preference_key TEXT NOT NULL,
  preference_value TEXT NOT NULL,
  strength SMALLINT NOT NULL DEFAULT 3,
  context TEXT,
  source_path TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(subject, preference_key, preference_value)
);

CREATE TABLE IF NOT EXISTS life_routines (
  id BIGSERIAL PRIMARY KEY,
  routine_name TEXT NOT NULL UNIQUE,
  cadence TEXT NOT NULL,
  day_of_week TEXT,
  time_text TEXT,
  owner TEXT,
  action_text TEXT NOT NULL,
  source_path TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS life_decision_signals (
  id BIGSERIAL PRIMARY KEY,
  domain TEXT NOT NULL,
  signal_key TEXT NOT NULL,
  signal_value TEXT NOT NULL,
  weight NUMERIC(5,2) NOT NULL DEFAULT 1.0,
  rationale TEXT,
  source_path TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(domain, signal_key, signal_value)
);

CREATE TABLE IF NOT EXISTS life_decisions (
  id BIGSERIAL PRIMARY KEY,
  domain TEXT NOT NULL,
  decision_summary TEXT NOT NULL,
  chosen_option TEXT,
  rejected_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  outcome TEXT,
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.70,
  source_path TEXT,
  decided_at_text TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
