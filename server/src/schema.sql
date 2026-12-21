-- BRB kiosk central database. Applied at every start; every statement is idempotent.
-- No child is identified anywhere: sessions are random ids created on the kiosk.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'editor', 'viewer')),
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS kiosks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  location        TEXT NOT NULL DEFAULT '',
  key_hash        TEXT NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at    TIMESTAMPTZ,
  app_version     TEXT,
  content_version INTEGER
);

CREATE TABLE IF NOT EXISTS sessions (
  id          UUID PRIMARY KEY,
  kiosk_id    UUID NOT NULL REFERENCES kiosks(id),
  started_at  TIMESTAMPTZ NOT NULL,
  ended_at    TIMESTAMPTZ,
  language    TEXT NOT NULL,
  completed   BOOLEAN NOT NULL DEFAULT FALSE,
  end_reason  TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_kiosk_started ON sessions (kiosk_id, started_at);
CREATE INDEX IF NOT EXISTS sessions_started ON sessions (started_at);

-- local_id is the event's id on its kiosk; (kiosk_id, local_id) makes uploads idempotent.
CREATE TABLE IF NOT EXISTS events (
  kiosk_id   UUID NOT NULL REFERENCES kiosks(id),
  local_id   BIGINT NOT NULL,
  session_id UUID NOT NULL,
  ts         TIMESTAMPTZ NOT NULL,
  type       TEXT NOT NULL,
  module     TEXT,
  data       JSONB,
  PRIMARY KEY (kiosk_id, local_id)
);
CREATE INDEX IF NOT EXISTS events_session ON events (session_id);
CREATE INDEX IF NOT EXISTS events_type_module ON events (type, module);
CREATE INDEX IF NOT EXISTS events_ts ON events (ts);

-- Every published content pack is kept, so any version can be restored.
CREATE TABLE IF NOT EXISTS content_versions (
  version      INTEGER PRIMARY KEY,
  pack         JSONB NOT NULL,
  note         TEXT NOT NULL DEFAULT '',
  published_by INTEGER REFERENCES users(id),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The single working copy that editors change before publishing.
CREATE TABLE IF NOT EXISTS content_draft (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  pack       JSONB NOT NULL,
  updated_by INTEGER REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id       BIGSERIAL PRIMARY KEY,
  user_id  INTEGER REFERENCES users(id),
  action   TEXT NOT NULL,
  detail   JSONB,
  at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
