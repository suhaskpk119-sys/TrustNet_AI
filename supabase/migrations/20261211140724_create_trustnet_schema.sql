/*
# TRUSTNET AI — core schema

1. Purpose
   Creates the unified fraud-intelligence database used by every module
   (Before Fraud checks, After Fraud incident registration, the 3D graph,
   the dashboard and reports).

2. New Tables
   - `incidents`: a reported fraud incident (title, description, category,
     dates, transaction details, suspected identifiers as entered by the user).
   - `identifiers`: normalised suspicious identifiers (upi / phone / url /
     email / other). Unique on `normalized` so the same identifier is reused
     across incidents instead of duplicated.
   - `incident_identifiers`: join table linking incidents to identifiers with
     the source of the link (user-entered or extracted from evidence).
   - `evidence`: uploaded evidence files (metadata + storage path + extracted
     text from OCR/text extraction + processing status).
   - `historical_matches`: log of preventive checks (identifier checked, how
     many matching incidents existed, resulting risk score) powering the
     dashboard "recent matches" feed.
   - `relationships`: co-occurrence edges between identifiers appearing in the
     same incident, powering the 3D intelligence graph.
   - `audit_logs`: audit trail of security-relevant actions.

3. Security
   - RLS enabled on every table.
   - This is an intentionally SHARED intelligence platform: every
     authenticated user reads all intelligence records (documented as
     intentional use of USING (true) for SELECT).
   - Writes are limited to authenticated users; incident/evidence deletion is
     restricted to the owning user (or rows with no owner).
   - Explicit GRANTs for the Data API on every table.
   - Private `evidence` storage bucket for uploaded files.

4. Notes
   - No destructive operations; idempotent via IF NOT EXISTS / drop-first
     policies.
*/

CREATE TABLE IF NOT EXISTS incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  incident_date date,
  incident_time text,
  transaction_date date,
  amount numeric(14,2),
  payment_method text,
  bank_provider text,
  reference_number text,
  suspected_phone text,
  suspected_upi text,
  suspected_url text,
  additional_details text,
  status text NOT NULL DEFAULT 'registered',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS identifiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('upi','phone','url','email','other')),
  normalized text NOT NULL UNIQUE,
  display text NOT NULL,
  verification_status text NOT NULL DEFAULT 'unverified',
  source text NOT NULL DEFAULT 'user',
  first_seen timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS incident_identifiers (
  incident_id uuid NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  identifier_id uuid NOT NULL REFERENCES identifiers(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'user',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (incident_id, identifier_id)
);

CREATE TABLE IF NOT EXISTS evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  filename text NOT NULL,
  file_type text NOT NULL,
  file_size integer NOT NULL,
  storage_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  extracted_text text,
  extracted_data jsonb,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS historical_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier_id uuid REFERENCES identifiers(id) ON DELETE SET NULL,
  checked_value text NOT NULL,
  checked_type text NOT NULL,
  matching_incident_count integer NOT NULL DEFAULT 0,
  risk_score integer NOT NULL DEFAULT 0,
  risk_category text NOT NULL DEFAULT 'LOW',
  checked_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_identifier_id uuid NOT NULL REFERENCES identifiers(id) ON DELETE CASCADE,
  target_identifier_id uuid NOT NULL REFERENCES identifiers(id) ON DELETE CASCADE,
  link_type text NOT NULL DEFAULT 'co_occurrence',
  incident_count integer NOT NULL DEFAULT 1,
  UNIQUE (source_identifier_id, target_identifier_id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  action text NOT NULL,
  entity text,
  entity_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_incident_identifiers_identifier ON incident_identifiers (identifier_id);
CREATE INDEX IF NOT EXISTS idx_incident_identifiers_incident ON incident_identifiers (incident_id);
CREATE INDEX IF NOT EXISTS idx_evidence_incident ON evidence (incident_id);
CREATE INDEX IF NOT EXISTS idx_incidents_created ON incidents (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_historical_matches_created ON historical_matches (created_at DESC);

ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE identifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_identifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE historical_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON incidents, evidence, historical_matches TO authenticated;
GRANT SELECT, INSERT ON identifiers, incident_identifiers, relationships, audit_logs TO authenticated;

-- Shared intelligence: every authenticated user can read all records.
DROP POLICY IF EXISTS "Authenticated can read incidents" ON incidents;
CREATE POLICY "Authenticated can read incidents" ON incidents FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated can create incidents" ON incidents;
CREATE POLICY "Authenticated can create incidents" ON incidents FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "Owners can update incidents" ON incidents;
CREATE POLICY "Owners can update incidents" ON incidents FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Owners can delete incidents" ON incidents;
CREATE POLICY "Owners can delete incidents" ON incidents FOR DELETE TO authenticated USING (user_id = auth.uid() OR user_id IS NULL);

DROP POLICY IF EXISTS "Authenticated can read identifiers" ON identifiers;
CREATE POLICY "Authenticated can read identifiers" ON identifiers FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated can create identifiers" ON identifiers;
CREATE POLICY "Authenticated can create identifiers" ON identifiers FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can read links" ON incident_identifiers;
CREATE POLICY "Authenticated can read links" ON incident_identifiers FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated can create links" ON incident_identifiers;
CREATE POLICY "Authenticated can create links" ON incident_identifiers FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can read evidence" ON evidence;
CREATE POLICY "Authenticated can read evidence" ON evidence FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated can upload evidence" ON evidence;
CREATE POLICY "Authenticated can upload evidence" ON evidence FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "Owners can update evidence" ON evidence;
CREATE POLICY "Owners can update evidence" ON evidence FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Owners can delete evidence" ON evidence;
CREATE POLICY "Owners can delete evidence" ON evidence FOR DELETE TO authenticated USING (user_id = auth.uid() OR user_id IS NULL);

DROP POLICY IF EXISTS "Authenticated can read matches" ON historical_matches;
CREATE POLICY "Authenticated can read matches" ON historical_matches FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated can create matches" ON historical_matches;
CREATE POLICY "Authenticated can create matches" ON historical_matches FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can read relationships" ON relationships;
CREATE POLICY "Authenticated can read relationships" ON relationships FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated can create relationships" ON relationships;
CREATE POLICY "Authenticated can create relationships" ON relationships FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Users can read audit logs" ON audit_logs;
CREATE POLICY "Users can read audit logs" ON audit_logs FOR SELECT TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);
DROP POLICY IF EXISTS "Users can create audit logs" ON audit_logs;
CREATE POLICY "Users can create audit logs" ON audit_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Private evidence storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('evidence','evidence',false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated manage evidence files" ON storage.objects;
CREATE POLICY "Authenticated manage evidence files" ON storage.objects
FOR ALL TO authenticated USING (bucket_id = 'evidence') WITH CHECK (bucket_id = 'evidence');
