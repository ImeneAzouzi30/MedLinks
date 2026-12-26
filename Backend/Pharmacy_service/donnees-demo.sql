-- Données de démonstration (pharmacies et pharmaciens fictifs) pour essayer le frontend.
-- À exécuter une seule fois dans pharmacy_db, après un premier démarrage de Pharmacy_service.
-- Les numéros de médicaments 1 à 5 sont ceux de Frontend/src/app/services/medicament.service.ts.
SET NAMES utf8mb4;

INSERT INTO pharmacie (nom, adresse, ville, telephone, latitude, longitude, type_pharmacie, garde_active, garde_expire_le, statut, motif_rejet, proprietaire_id,
  pharmacien_nom, pharmacien_prenom, pharmacien_email, pharmacien_telephone, numero_ordre, date_demande, date_decision, actif) VALUES
('Pharmacie El Amal',      '12 rue de Marseille',           'Tunis',    '71 000 000', 36.8008, 10.1830, 'JOUR', b'0', NULL, 'VALIDEE',    NULL, 9001,
  'Ben Salah', 'Amira', 'pharmacien9001@example.com', '20 000 001', 'DEMO-9001', NOW(), NOW(), b'1'),
('Pharmacie Ibn Sina',     '45 avenue de la Liberté',       'Tunis',    '71 000 001', 36.8118, 10.1805, 'NUIT', b'0', NULL, 'VALIDEE',    NULL, 9002,
  'Trabelsi', 'Sami', 'pharmacien9002@example.com', '20 000 002', 'DEMO-9002', NOW(), NOW(), b'1'),
('Pharmacie Centrale',     '8 avenue Habib Bourguiba',      'Tunis',    '71 000 002', 36.7998, 10.1865, 'JOUR', b'0', NULL, 'VALIDEE',    NULL, 9003,
  'Gharbi', 'Nadia', 'pharmacien9003@example.com', '20 000 003', 'DEMO-9003', NOW(), NOW(), b'1'),
('Pharmacie du Lac',       'Rue du Lac Biwa',               'Tunis',    '71 000 003', 36.8325, 10.2330, 'JOUR', b'0', NULL, 'VALIDEE',    NULL, 9004,
  'Mansour', 'Karim', 'pharmacien9004@example.com', '20 000 004', 'DEMO-9004', NOW(), NOW(), b'1'),
('Pharmacie Carthage',     '3 rue Didon',                   'Carthage', '71 000 004', 36.8545, 10.3300, 'JOUR', b'0', NULL, 'EN_ATTENTE', NULL, 9005,
  'Jaziri', 'Leila', 'pharmacien9005@example.com', '20 000 005', 'DEMO-9005', NOW(), NULL, b'1'),
('Pharmacie Les Jasmins',  '20 avenue Taïeb Mhiri',         'Ariana',   '71 000 005', 36.8625, 10.1956, 'NUIT', b'0', NULL, 'EN_ATTENTE', NULL, 9006,
  'Khelifi', 'Omar', 'pharmacien9006@example.com', '20 000 006', 'DEMO-9006', NOW(), NULL, b'1'),
('Pharmacie du Port',      'Quai Tarik Ibn Ziad',           'Bizerte',  '72 000 006', 37.2744,  9.8739, 'JOUR', b'0', NULL, 'REJETEE',    'Adresse incomplète', 9007,
  'Bouzid', 'Hela', 'pharmacien9007@example.com', '20 000 007', 'DEMO-9007', NOW(), NOW(), b'1');

INSERT INTO stock (pharmacie_id, medicament_id, quantite, seuil_critique, date_miseajour)
SELECT p.id, s.medicament_id, s.quantite, s.seuil, NOW()
FROM pharmacie p
JOIN (
  SELECT 9001 AS proprietaire, 1 AS medicament_id, 48 AS quantite, 10 AS seuil
  UNION ALL SELECT 9001, 2, 23, 8
  UNION ALL SELECT 9001, 3, 2, 5
  UNION ALL SELECT 9001, 4, 0, 4
  UNION ALL SELECT 9002, 1, 15, 5
  UNION ALL SELECT 9002, 3, 12, 5
  UNION ALL SELECT 9003, 1, 30, 10
  UNION ALL SELECT 9003, 5, 9, 5
  UNION ALL SELECT 9004, 2, 6, 5
) s ON s.proprietaire = p.proprietaire_id;
