-- Migration : deGarde remplacé par typePharmacie, gardeActive et gardeExpireLe
-- À exécuter manuellement sur la base de Pharmacy_service (pharmacy_db par défaut).
-- ATTENTION : supprime définitivement toutes les pharmacies et tous les stocks.
-- Les tables sont recréées au prochain démarrage (spring.jpa.hibernate.ddl-auto=update).

DROP TABLE stock;
DROP TABLE pharmacie;
