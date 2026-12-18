-- IQAC Uttaranchal University CMS PostgreSQL Schema

CREATE TABLE IF NOT EXISTS media_assets (
  id SERIAL PRIMARY KEY,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  module_slug TEXT NOT NULL DEFAULT 'general',
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cms_modules (
  module_slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  initialized BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accreditations (
  id SERIAL PRIMARY KEY,
  label TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Accreditation',
  grade TEXT NOT NULL DEFAULT '',
  asset TEXT NOT NULL,
  media_id INTEGER REFERENCES media_assets(id) ON DELETE SET NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  link_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accreditations_status_order
  ON accreditations (status, sort_order, id);

CREATE TABLE IF NOT EXISTS cms_entries (
  id SERIAL PRIMARY KEY,
  module_slug TEXT NOT NULL,
  entry_type TEXT NOT NULL DEFAULT 'item',
  title TEXT NOT NULL DEFAULT '',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  media_id INTEGER REFERENCES media_assets(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cms_entries_module_order
  ON cms_entries (module_slug, status, sort_order, id);

CREATE TABLE IF NOT EXISTS cms_audit_logs (
  id SERIAL PRIMARY KEY,
  module_slug TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cms_audit_logs_created
  ON cms_audit_logs (created_at DESC);
