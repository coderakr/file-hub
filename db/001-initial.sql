CREATE SCHEMA IF NOT EXISTS filehub;

CREATE TABLE IF NOT EXISTS filehub.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  password TEXT,
  guest BOOLEAN NOT NULL DEFAULT false,
  quota BIGINT NOT NULL CHECK (quota > 0)
);

CREATE TABLE IF NOT EXISTS filehub.sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES filehub.users(id) ON DELETE CASCADE,
  expires BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS filehub.folders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES filehub.users(id),
  name TEXT NOT NULL,
  color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS filehub.files (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES filehub.users(id),
  name TEXT NOT NULL,
  size BIGINT NOT NULL CHECK (size >= 0),
  mime TEXT NOT NULL,
  category TEXT NOT NULL,
  folder TEXT REFERENCES filehub.folders(id),
  starred BOOLEAN NOT NULL DEFAULT false,
  deleted BOOLEAN NOT NULL DEFAULT false,
  created TIMESTAMPTZ NOT NULL DEFAULT now(),
  object_key TEXT NOT NULL,
  sample BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS filehub.shares (
  token TEXT PRIMARY KEY,
  file_id TEXT NOT NULL REFERENCES filehub.files(id) ON DELETE CASCADE,
  expires BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS filehub.grants (
  file_id TEXT NOT NULL REFERENCES filehub.files(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  permission TEXT NOT NULL CHECK (permission IN ('viewer','editor')),
  PRIMARY KEY (file_id, email)
);

CREATE TABLE IF NOT EXISTS filehub.uploads (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES filehub.users(id),
  name TEXT NOT NULL,
  size BIGINT NOT NULL CHECK (size > 0),
  mime TEXT NOT NULL,
  folder TEXT REFERENCES filehub.folders(id),
  object_key TEXT NOT NULL,
  upload_id TEXT,
  created BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS filehub.parts (
  upload_id TEXT NOT NULL REFERENCES filehub.uploads(id) ON DELETE CASCADE,
  part INTEGER NOT NULL CHECK (part > 0),
  size BIGINT NOT NULL,
  etag TEXT NOT NULL,
  PRIMARY KEY (upload_id, part)
);

CREATE TABLE IF NOT EXISTS filehub.activity (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES filehub.users(id),
  action TEXT NOT NULL,
  name TEXT NOT NULL,
  created TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS filehub.rate_limits (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  reset BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS files_owner ON filehub.files(user_id);

CREATE INDEX IF NOT EXISTS folders_owner ON filehub.folders(user_id);

CREATE INDEX IF NOT EXISTS uploads_owner ON filehub.uploads(user_id);

CREATE INDEX IF NOT EXISTS activity_owner ON filehub.activity(user_id,created DESC);

CREATE INDEX IF NOT EXISTS grants_email ON filehub.grants(email);

CREATE INDEX IF NOT EXISTS shares_file ON filehub.shares(file_id);
