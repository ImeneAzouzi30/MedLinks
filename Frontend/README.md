# MedLinks, frontend

Angular 21, en français. Branché sur Pharmacy_service et reservation_service, à travers l'API Gateway (port 8085).

## Lancer

Démarrer dans l'ordre : MySQL et RabbitMQ, eureka, api_gateway, Pharmacy_service, reservation_service et approvisionnement_fournisseurs_service. Puis :

```
npm install
npm start
```

Le site s'ouvre sur http://localhost:4200. Pour avoir des pharmacies à afficher, exécuter une fois
`Backend/Pharmacy_service/donnees-demo.sql` dans `pharmacy_db`.

## Écrans

| Adresse | Écran |
|---|---|
| `/` | Accueil |
| `/recherche` | Pharmacies qui ont un médicament, avec la carte ; sinon, alerte de retour en stock |
| `/pharmacies/:id` | Fiche et réservation |
| `/panier` | Médicaments d'une seule pharmacie, à réserver sous un seul code. Gardé dans le navigateur. Limite de 5 par médicament : `services/panier.service.ts` et `reservation.quantite-max` |
| `/reservations` | Réservations du client |
| `/notifications` | Notifications du client (toasts à l'ouverture du site) |
| `/pharmacien` | Tableau de bord, réservations, stock, fiche, inscription |
| `/pharmacien/notifications` | Décisions de l'administrateur et réservations (toasts à l'ouverture de l'espace) |
| `/administrateur` | Pharmacies à examiner, liste complète |
| `/administrateur/pharmacies/:id` | Dossier de vérification : pharmacien, pharmacie, pièces, historique, décision |
| `/administrateur/fournisseurs` | Recherche, validation et désactivation des fournisseurs |
| `/administrateur/offres` | Consultation et recherche des offres fournisseurs |
| `/administrateur/reservations` | Historique des réservations en pharmacie et des offres |

## Provisoire, en attendant les autres services

| Aujourd'hui | À remplacer par |
|---|---|
| Cinq médicaments fictifs dans `services/medicament.service.ts` | `GET /api/medicines` (Medicine_service) |
| Client n° 1 dans `environments/environment.ts` | Client connecté (user_service) |
| Pharmacien choisi dans le menu, `pharmacien/pharmacie-courante.ts` | Pharmacien connecté |
| Coordonnées du pharmacien saisies avec sa pharmacie | Compte du pharmacien (user_service) |
| Espaces pharmacien et administrateur ouverts à tous | Contrôle des rôles (user_service et Gateway) |

Les pièces justificatives sont lisibles par toute personne qui connaît leur adresse : n'y mettre que de faux documents
tant que le contrôle des rôles n'existe pas. Elles sont enregistrées dans `Backend/Pharmacy_service/pieces`, hors de Git (`PIECES_DIR`).

L'e-mail de décision est envoyé seulement si `MAIL_HOST`, `MAIL_USERNAME` et `MAIL_PASSWORD` sont définis avant de lancer
Pharmacy_service (`MAIL_PORT` : 587 par défaut).

Les adresses de la carte viennent de Nominatim (OpenStreetMap) : la position placée sur la carte lui est envoyée.

L'adresse de la Gateway se règle dans `src/environments/environment.ts`.
