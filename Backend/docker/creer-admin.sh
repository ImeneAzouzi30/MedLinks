#!/bin/sh
# Le compte administrateur existe dans Keycloak (realm importé) ; il lui faut aussi sa ligne dans medlinks_user.
set -e
psql -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO users (keycloak_id, email, prenom, nom, role)
SELECT '00000000-0000-4000-8000-000000000001', 'admin@medlinks.tn', 'Admin', 'MedLinks', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@medlinks.tn');
SQL
