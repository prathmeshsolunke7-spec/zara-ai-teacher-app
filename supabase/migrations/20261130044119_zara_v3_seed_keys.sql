/*
# ZARA v3.0 — seed demo keys and admin key

## Changes
- Adds the admin key "ZARA-ADMIN-PRATHMESH" (type owner) used when Prathmesh logs in via email.
- Adds demo USER keys "ZARA-100" and "ZARA-VIP-200" for regular users.
- Keeps the existing ZARA-OWNER-2026 owner key.
- All inserts are idempotent (WHERE NOT EXISTS).
*/

INSERT INTO zara_keys (key_value, key_type, label, is_active)
SELECT 'ZARA-ADMIN-PRATHMESH', 'owner', 'Prathmesh (Admin)', true
WHERE NOT EXISTS (SELECT 1 FROM zara_keys WHERE key_value = 'ZARA-ADMIN-PRATHMESH');

INSERT INTO zara_keys (key_value, key_type, label, is_active)
SELECT 'ZARA-100', 'user', 'Demo User Key', true
WHERE NOT EXISTS (SELECT 1 FROM zara_keys WHERE key_value = 'ZARA-100');

INSERT INTO zara_keys (key_value, key_type, label, is_active)
SELECT 'ZARA-VIP-200', 'user', 'VIP User Key', true
WHERE NOT EXISTS (SELECT 1 FROM zara_keys WHERE key_value = 'ZARA-VIP-200');
