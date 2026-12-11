/*
# TRUSTNET AI — seed synthetic demo data

1. Purpose
   Populates the shared intelligence database with clearly FICTIONAL sample
   incidents so every feature (dashboard, graph, matching, reports) can be
   demonstrated end-to-end without real data.

2. Data design
   - 6 synthetic incidents across different categories and dates, owned by no
     user (user_id NULL) so they are visible to any signed-in account.
   - A repeated UPI identifier (fraud.upi@syntheticbank) shared by 3 incidents
     to demonstrate one identifier appearing across multiple incidents.
   - A repeated phone identifier (9800000001) shared by 3 incidents.
   - A unique UPI identifier (onetimer@syntheticpay) appearing in exactly one
     incident.
   - A URL on the reserved example domain (example-phishing.example) also in
     one incident only.
   - Co-occurrence relationships between identifiers of the same incident.
   - Historical-match log rows so the dashboard has recent activity.

3. Security
   - Rows are inserted with user_id NULL: readable by every authenticated
     user; deletable by anyone signed in (prototype demo semantics).
   - No real persons, numbers, accounts or statistics are represented.

4. Notes
   - All identifiers use the synthetic/reserved style (syntheticbank,
     syntheticpay, example domains, 98000000xx numbers) and every incident
     title carries the marker "SYNTHETIC DEMO".
   - Idempotent: the whole seed is guarded by a NOT EXISTS check on the first
     incident title, and the relationship insert uses DISTINCT plus an ON
     CONFLICT clause because a pair can co-occur in several incidents.
*/

DO $$
DECLARE
  upi_shared uuid;
  upi_unique uuid;
  upi_extra uuid;
  phone_shared uuid;
  phone_unique uuid;
  url_phish uuid;
  inc1 uuid;
  inc2 uuid;
  inc3 uuid;
  inc4 uuid;
  inc5 uuid;
  inc6 uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM incidents WHERE title = 'SYNTHETIC DEMO - Fake customer care UPI refund') THEN
    RETURN;
  END IF;

  INSERT INTO identifiers (type, normalized, display, verification_status, source, first_seen, last_seen)
  VALUES ('upi', 'fraud.upi@syntheticbank', 'fraud.upi@syntheticbank', 'reported', 'user', now() - interval '40 days', now() - interval '3 days');
  SELECT id INTO upi_shared FROM identifiers WHERE normalized = 'fraud.upi@syntheticbank';

  INSERT INTO identifiers (type, normalized, display, verification_status, source, first_seen, last_seen)
  VALUES ('upi', 'onetimer@syntheticpay', 'onetimer@syntheticpay', 'unverified', 'user', now() - interval '10 days', now() - interval '10 days');
  SELECT id INTO upi_unique FROM identifiers WHERE normalized = 'onetimer@syntheticpay';

  INSERT INTO identifiers (type, normalized, display, verification_status, source, first_seen, last_seen)
  VALUES ('upi', 'quick.pay@syntheticwallet', 'quick.pay@syntheticwallet', 'reported', 'evidence', now() - interval '25 days', now() - interval '5 days');
  SELECT id INTO upi_extra FROM identifiers WHERE normalized = 'quick.pay@syntheticwallet';

  INSERT INTO identifiers (type, normalized, display, verification_status, source, first_seen, last_seen)
  VALUES ('phone', '9800000001', '+91 9800000001', 'reported', 'user', now() - interval '35 days', now() - interval '6 days');
  SELECT id INTO phone_shared FROM identifiers WHERE normalized = '9800000001';

  INSERT INTO identifiers (type, normalized, display, verification_status, source, first_seen, last_seen)
  VALUES ('phone', '9811111009', '+91 9811111009', 'unverified', 'evidence', now() - interval '8 days', now() - interval '8 days');
  SELECT id INTO phone_unique FROM identifiers WHERE normalized = '9811111009';

  INSERT INTO identifiers (type, normalized, display, verification_status, source, first_seen, last_seen)
  VALUES ('url', 'example-phishing.example', 'example-phishing.example', 'reported', 'user', now() - interval '20 days', now() - interval '20 days');
  SELECT id INTO url_phish FROM identifiers WHERE normalized = 'example-phishing.example';

  inc1 := gen_random_uuid();
  INSERT INTO incidents (id, user_id, title, description, category, incident_date, incident_time, transaction_date, amount, payment_method, bank_provider, reference_number, suspected_phone, suspected_upi, suspected_url, status, created_at)
  VALUES (inc1, NULL,
    'SYNTHETIC DEMO - Fake customer care UPI refund',
    'FICTIONAL SAMPLE DATA: The reporter received a call from a number claiming to be bank support and was asked to send a "verification payment" to fraud.upi@syntheticbank. This incident is entirely invented for demonstration.',
    'Fake customer care', CURRENT_DATE - 40, '11:20', CURRENT_DATE - 40, 9500, 'UPI', 'Synthetic Bank of Demo', 'UTRDEMO10001', '9800000001', 'fraud.upi@syntheticbank', NULL, 'registered', now() - interval '40 days');

  inc2 := gen_random_uuid();
  INSERT INTO incidents (id, user_id, title, description, category, incident_date, incident_time, transaction_date, amount, payment_method, bank_provider, reference_number, suspected_phone, suspected_upi, suspected_url, status, created_at)
  VALUES (inc2, NULL,
    'SYNTHETIC DEMO - Lottery advance fee request',
    'FICTIONAL SAMPLE DATA: A WhatsApp message announced a lottery win and requested a small "processing fee" to fraud.upi@syntheticbank. Entirely invented for demonstration.',
    'Investment scam', CURRENT_DATE - 20, '16:45', CURRENT_DATE - 20, 25000, 'UPI', 'Demo Wallet Ltd', 'UTRDEMO10002', '9800000001', 'fraud.upi@syntheticbank', NULL, 'registered', now() - interval '20 days');

  inc3 := gen_random_uuid();
  INSERT INTO incidents (id, user_id, title, description, category, incident_date, incident_time, transaction_date, amount, payment_method, bank_provider, reference_number, suspected_phone, suspected_upi, suspected_url, status, created_at)
  VALUES (inc3, NULL,
    'SYNTHETIC DEMO - Phishing page collecting card details',
    'FICTIONAL SAMPLE DATA: The reporter entered card details on example-phishing.example after an SMS warning that their KYC had expired. Two small debits followed via quick.pay@syntheticwallet. Entirely invented for demonstration.',
    'Phishing / fake website', CURRENT_DATE - 20, '19:05', CURRENT_DATE - 19, 4800, 'Card', 'Demo Payments Co', 'UTRDEMO10003', NULL, 'quick.pay@syntheticwallet', 'example-phishing.example', 'registered', now() - interval '19 days');

  inc4 := gen_random_uuid();
  INSERT INTO incidents (id, user_id, title, description, category, incident_date, incident_time, transaction_date, amount, payment_method, bank_provider, reference_number, suspected_phone, suspected_upi, suspected_url, status, created_at)
  VALUES (inc4, NULL,
    'SYNTHETIC DEMO - Online purchase never delivered',
    'FICTIONAL SAMPLE DATA: An item ordered through a social-media seller was never delivered after payment to onetimer@syntheticpay. Entirely invented for demonstration.',
    'Online purchase fraud', CURRENT_DATE - 10, '13:30', CURRENT_DATE - 10, 3200, 'UPI', 'Demo Pay', 'UTRDEMO10004', '9811111009', 'onetimer@syntheticpay', NULL, 'registered', now() - interval '10 days');

  inc5 := gen_random_uuid();
  INSERT INTO incidents (id, user_id, title, description, category, incident_date, incident_time, transaction_date, amount, payment_method, bank_provider, reference_number, suspected_phone, suspected_upi, suspected_url, status, created_at)
  VALUES (inc5, NULL,
    'SYNTHETIC DEMO - Job task scam with upfront deposit',
    'FICTIONAL SAMPLE DATA: A "part-time task" scheme asked for increasing deposits to fraud.upi@syntheticbank before payouts that never arrived. Entirely invented for demonstration.',
    'Job / task scam', CURRENT_DATE - 6, '10:15', CURRENT_DATE - 6, 15000, 'UPI', 'Demo Wallet Ltd', 'UTRDEMO10005', '9800000002', 'fraud.upi@syntheticbank', NULL, 'registered', now() - interval '6 days');

  inc6 := gen_random_uuid();
  INSERT INTO incidents (id, user_id, title, description, category, incident_date, incident_time, transaction_date, amount, payment_method, bank_provider, reference_number, suspected_phone, suspected_upi, suspected_url, status, created_at)
  VALUES (inc6, NULL,
    'SYNTHETIC DEMO - OTP impersonation call',
    'FICTIONAL SAMPLE DATA: A caller claiming to be a bank officer asked the reporter to read out an OTP; a subsequent debit went to quick.pay@syntheticwallet. Entirely invented for demonstration.',
    'Impersonation', CURRENT_DATE - 5, '08:50', CURRENT_DATE - 5, 12000, 'UPI', 'Demo Bank', 'UTRDEMO10006', '9800000001', 'quick.pay@syntheticwallet', NULL, 'registered', now() - interval '5 days');

  -- Incident-identifier links
  INSERT INTO incident_identifiers (incident_id, identifier_id, source) VALUES
    (inc1, upi_shared, 'user'), (inc1, phone_shared, 'user'),
    (inc2, upi_shared, 'user'), (inc2, phone_shared, 'user'),
    (inc3, upi_extra, 'evidence'), (inc3, url_phish, 'user'),
    (inc4, upi_unique, 'user'), (inc4, phone_unique, 'user'),
    (inc5, upi_shared, 'user'),
    (inc6, phone_shared, 'user'), (inc6, upi_extra, 'evidence');

  -- Co-occurrence relationships (distinct pairs within the same incident)
  INSERT INTO relationships (source_identifier_id, target_identifier_id, incident_count)
  SELECT DISTINCT ON (LEAST(a.identifier_id, b.identifier_id), GREATEST(a.identifier_id, b.identifier_id))
         LEAST(a.identifier_id, b.identifier_id),
         GREATEST(a.identifier_id, b.identifier_id),
         1
  FROM incident_identifiers a
  JOIN incident_identifiers b
    ON a.incident_id = b.incident_id AND a.identifier_id < b.identifier_id
  ON CONFLICT (source_identifier_id, target_identifier_id) DO NOTHING;

  -- Historical match log entries (demonstration activity)
  INSERT INTO historical_matches (identifier_id, checked_value, checked_type, matching_incident_count, risk_score, risk_category, checked_by, created_at)
  VALUES
    (upi_shared, 'fraud.upi@syntheticbank', 'upi', 3, 78, 'HIGH', NULL, now() - interval '4 days'),
    (phone_shared, '9800000001', 'phone', 3, 74, 'HIGH', NULL, now() - interval '3 days'),
    (upi_unique, 'onetimer@syntheticpay', 'upi', 1, 41, 'MODERATE', NULL, now() - interval '2 days'),
    (url_phish, 'example-phishing.example', 'url', 1, 44, 'MODERATE', NULL, now() - interval '1 day');
END $$;
