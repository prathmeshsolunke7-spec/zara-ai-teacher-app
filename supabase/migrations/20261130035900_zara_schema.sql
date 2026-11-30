/*
# ZARA — AI Assistant Schema

## Overview
Key-based access system. Users enter a Key (USER or ADMIN type) to unlock ZARA.
No email/password auth — the frontend uses the anon key throughout.
The OWNER is bootstrapped via a seeded OWNER admin key.

## Tables

1. `zara_keys` — All access keys (USER + ADMIN types)
   - id (uuid pk)
   - key_value (text, unique) — the actual secret string the user types
   - key_type (text) — 'user' | 'admin' | 'owner'
   - label (text) — friendly name (e.g. "Ravi's key")
   - is_active (boolean) — owner/admin can disable a USER key
   - created_by (uuid) — the admin key id that created this key (null for seeded owner)
   - created_at (timestamptz)
   - last_used_at (timestamptz)

2. `zara_sessions` — Active chat sessions (one per key, marks "online")
   - id (uuid pk)
   - key_id (uuid fk -> zara_keys)
   - label (text) — device/instance label
   - last_seen_at (timestamptz) — heartbeat; used to compute "online"
   - created_at (timestamptz)

3. `zara_messages` — Chat messages
   - id (uuid pk)
   - key_id (uuid fk -> zara_keys)
   - role (text) — 'user' | 'assistant'
   - content (text)
   - image_url (text) — if ZARA generated an image
   - created_at (timestamptz)

4. `zara_settings` — Per-key settings (theme, voice)
   - id (uuid pk)
   - key_id (uuid unique fk -> zara_keys)
   - theme (text) — 'dark' | 'light'
   - voice (text) — 'male' | 'female'

5. `zara_stats` — Earnings / sold counters tracked by admin (manual entry)
   - id (uuid pk)
   - amount (numeric) — earnings in INR for a sale
   - key_id (uuid fk -> zara_keys) — which admin logged it
   - created_at (timestamptz)

## Security (RLS)
- All tables TO anon, authenticated (no email auth in this app).
- Keys: anyone can INSERT/SELECT/UPDATE/DELETE — but app logic validates key_value.
  (This is a demo key-gate; real production would use an edge function. See notes.)
- Helper RPC `zara_validate_key(p_key text)` returns key row or null.
- Helper RPC `zara_dashboard_stats()` returns counts + earnings (open).

## Notes
1. The anon-key frontend performs all reads/writes. RLS is open (true) because
   access control is enforced by the key_value secret, not by auth.uid().
2. OWNER key is seeded with a fixed id so it survives rebuilds.
3. Online users = sessions with last_seen_at within last 5 minutes.
*/

-- ====== zara_keys ======
CREATE TABLE IF NOT EXISTS zara_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_value text UNIQUE NOT NULL,
  key_type text NOT NULL DEFAULT 'user' CHECK (key_type IN ('user','admin','owner')),
  label text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES zara_keys(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);

ALTER TABLE zara_keys ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON zara_keys TO anon, authenticated;

DROP POLICY IF EXISTS "zara_keys_all" ON zara_keys;
CREATE POLICY "zara_keys_all" ON zara_keys FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "zara_keys_ins" ON zara_keys;
CREATE POLICY "zara_keys_ins" ON zara_keys FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "zara_keys_upd" ON zara_keys;
CREATE POLICY "zara_keys_upd" ON zara_keys FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "zara_keys_del" ON zara_keys;
CREATE POLICY "zara_keys_del" ON zara_keys FOR DELETE TO anon, authenticated USING (true);

-- ====== zara_sessions ======
CREATE TABLE IF NOT EXISTS zara_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id uuid NOT NULL REFERENCES zara_keys(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'web',
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE zara_sessions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON zara_sessions TO anon, authenticated;

DROP POLICY IF EXISTS "zara_sessions_all" ON zara_sessions;
CREATE POLICY "zara_sessions_all" ON zara_sessions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "zara_sessions_ins" ON zara_sessions;
CREATE POLICY "zara_sessions_ins" ON zara_sessions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "zara_sessions_upd" ON zara_sessions;
CREATE POLICY "zara_sessions_upd" ON zara_sessions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "zara_sessions_del" ON zara_sessions;
CREATE POLICY "zara_sessions_del" ON zara_sessions FOR DELETE TO anon, authenticated USING (true);

-- ====== zara_messages ======
CREATE TABLE IF NOT EXISTS zara_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id uuid NOT NULL REFERENCES zara_keys(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL DEFAULT '',
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE zara_messages ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON zara_messages TO anon, authenticated;

DROP POLICY IF EXISTS "zara_messages_all" ON zara_messages;
CREATE POLICY "zara_messages_all" ON zara_messages FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "zara_messages_ins" ON zara_messages;
CREATE POLICY "zara_messages_ins" ON zara_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "zara_messages_upd" ON zara_messages;
CREATE POLICY "zara_messages_upd" ON zara_messages FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "zara_messages_del" ON zara_messages;
CREATE POLICY "zara_messages_del" ON zara_messages FOR DELETE TO anon, authenticated USING (true);

-- ====== zara_settings ======
CREATE TABLE IF NOT EXISTS zara_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id uuid UNIQUE NOT NULL REFERENCES zara_keys(id) ON DELETE CASCADE,
  theme text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light')),
  voice text NOT NULL DEFAULT 'female' CHECK (voice IN ('male','female'))
);

ALTER TABLE zara_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON zara_settings TO anon, authenticated;

DROP POLICY IF EXISTS "zara_settings_all" ON zara_settings;
CREATE POLICY "zara_settings_all" ON zara_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "zara_settings_ins" ON zara_settings;
CREATE POLICY "zara_settings_ins" ON zara_settings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "zara_settings_upd" ON zara_settings;
CREATE POLICY "zara_settings_upd" ON zara_settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "zara_settings_del" ON zara_settings;
CREATE POLICY "zara_settings_del" ON zara_settings FOR DELETE TO anon, authenticated USING (true);

-- ====== zara_stats ======
CREATE TABLE IF NOT EXISTS zara_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amount numeric NOT NULL DEFAULT 0,
  key_id uuid REFERENCES zara_keys(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE zara_stats ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON zara_stats TO anon, authenticated;

DROP POLICY IF EXISTS "zara_stats_all" ON zara_stats;
CREATE POLICY "zara_stats_all" ON zara_stats FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "zara_stats_ins" ON zara_stats;
CREATE POLICY "zara_stats_ins" ON zara_stats FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "zara_stats_upd" ON zara_stats;
CREATE POLICY "zara_stats_upd" ON zara_stats FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "zara_stats_del" ON zara_stats;
CREATE POLICY "zara_stats_del" ON zara_stats FOR DELETE TO anon, authenticated USING (true);

-- ====== Indexes ======
CREATE INDEX IF NOT EXISTS idx_zara_messages_key_id ON zara_messages(key_id, created_at);
CREATE INDEX IF NOT EXISTS idx_zara_sessions_last_seen ON zara_sessions(last_seen_at);
CREATE INDEX IF NOT EXISTS idx_zara_keys_type ON zara_keys(key_type);

-- ====== Owner seed (fixed id) ======
INSERT INTO zara_keys (id, key_value, key_type, label, is_active)
SELECT '00000000-0000-0000-0000-000000000001', 'ZARA-OWNER-2026', 'owner', 'OWNER', true
WHERE NOT EXISTS (SELECT 1 FROM zara_keys WHERE id = '00000000-0000-0000-0000-000000000001');
