# MedLinks : dossier technique

Ce document décrit l'application réalisée. Le lancement, les ports, les comptes de test et les écarts avec la validation 1 sont dans le [README](../README.md).

## 1. Architecture

![Architecture finale](Diagrams/architecture-finale.png)

Le site Angular parle seulement à la Gateway. La Gateway trouve le service dans Eureka par son nom (`lb://pharmacy-service`), puis lui transmet la requête. Chaque service a sa propre base : aucun service ne lit la base d'un autre.

| Service | Rôle | Base |
|---|---|---|
| MS1 Utilisateurs | Inscription, connexion, rôles ; les mots de passe sont gérés par Keycloak | PostgreSQL `medlinks_user` |
| MS2 Médicaments | Catalogue, équivalents, retrait du marché | MySQL `medicine_db` |
| MS3 Pharmacies | Dossier et validation des pharmacies, garde, stocks, alertes de retour en stock | MySQL `pharmacy_db` |
| MS4 Ordonnances | Dépôt du fichier, validation quand la réservation est confirmée | MongoDB `prescription_db` |
| MS5 Réservations (partagé) | Réservations, panier, offres réservées et reçues, notifications en direct | MySQL `reservation_db` |
| MS6 Approvisionnement | Fournisseurs, offres des laboratoires et offres solidaires | PostgreSQL `approvisionnement_db` |

Versions : Java 17, Spring Boot 4.2.0 et Spring Cloud 2026.0.0 (MS4 : Spring Boot 3.2.5), Angular 21, Keycloak 26.8.4.

## 2. Sécurité

![Connexion, 401, 403 et 503](Diagrams/sequence-securite-et-panne.png)

- Keycloak crée le jeton JWT (realm `projet-web`, client `gateway`). Le jeton contient le rôle.
- Chaque service vérifie lui-même la signature du jeton avec la clé publique de Keycloak.
- Cinq rôles existent : `PATIENT`, `PHARMACIEN`, `RESPONSABLE_PHARMACIE`, `FOURNISSEUR`, `ADMIN`.
- L'utilisateur est toujours la personne connectée : il vient du jeton, personne ne saisit son numéro.
- Un compte ne voit que ses données : un patient ne lit pas les réservations d'un autre, un pharmacien ne gère que sa pharmacie, un fournisseur ne voit que les réservations de ses offres.

| Cas | Réponse |
|---|---|
| Pas de jeton, jeton faux ou expiré | 401 |
| Jeton correct mais rôle ou compte non autorisé | 403 |

Sont publics : la consultation des médicaments, des pharmacies, des disponibilités et des offres solidaires, l'inscription, la connexion et la documentation Swagger.

## 3. Communication entre services

### 3.1 Synchrone : OpenFeign

Les services s'appellent par leur nom Eureka, sans adresse écrite dans le code.

| Appelant | Appelé | Pourquoi |
|---|---|---|
| MS5 | MS3 | Pharmacie validée, stock, heure limite selon les horaires |
| MS5 | MS2, MS4 | Médicament sur ordonnance, ordonnance du patient |
| MS5 | MS6 | Quantité restante d'une offre, offres du fournisseur connecté |
| MS3, MS4, MS5 | MS1 | Identité du compte connecté (`GET /api/users/me`) |
| MS4 | MS2, MS5 | Médicaments de l'ordonnance, réservations liées |
| MS6 | MS2 | Médicament de l'offre |
| MS2 | MS3 | Refuser de supprimer un médicament encore en stock dans une pharmacie |
| MS1 | MS5 | Refuser de supprimer un compte qui a une réservation en cours |

Si le service appelé est arrêté, l'appelant répond 503 avec un message clair, et le reste du site continue à fonctionner.

### 3.2 Asynchrone : RabbitMQ

| De | Vers | Messages | Effet |
|---|---|---|---|
| MS5 | MS3 | `reservation.created` | Bloquer les boîtes |
| MS5 | MS3 | `reservation.rejected`, `.cancelled`, `.expired` | Rendre les boîtes au stock |
| MS5 | MS3 | `reservation.collected` | Sortir les boîtes du stock |
| MS3 | MS5 | `stock.reserved`, `.refused`, `.released`, `.collected` | Confirmer ou refuser la réservation |
| MS5 | MS6 | `reservation.confirmed`, `.expired` | Diminuer ou rendre la quantité d'une offre |
| MS6 | MS5 | `reservation.refused` | Refuser si la quantité ne suffit plus |
| MS5 | MS4 | `ordonnance.acceptee` | Valider l'ordonnance jointe à la réservation confirmée |
| MS6 | MS6 | `offre.published`, `.exhausted` | Créer les notifications |
| MS2 | MS3 | `medicine.deleted` | Enlever le médicament des stocks et des alertes |
| MS2 | MS3 | `medicine.withdrawn` | Prévenir les pharmacies qui l'ont en stock |
| MS4 | file de suivi | `prescription.uploaded`, `.validated`, `.rejected` | Garder une trace |

Entre MS5, MS3 et MS6 :

- un message reçu deux fois n'est appliqué qu'une fois, grâce au code de la réservation ;
- si RabbitMQ est arrêté, MS5 garde le message et le renvoie plus tard ;
- un message qui échoue plusieurs fois part dans une file `.dlq`, où on peut le relire.

MS4 suit les mêmes règles pour `ordonnance.acceptee` : seule une ordonnance en attente change, et un message en échec part dans `prescription.reservations.dlq`. Si MS4 est arrêté, le message attend dans la file et l'ordonnance est validée au redémarrage.

## 4. Parcours principaux

### 4.1 Réserver un médicament

![Réservation](Diagrams/sequence-reservation.png)

1. Le patient réserve. MS5 vérifie la pharmacie, le stock et l'ordonnance, puis répond 201 avec le statut `EN_ATTENTE`.
2. Le pharmacien a 3 heures d'ouverture pour répondre.
3. S'il confirme, MS3 bloque les boîtes et MS5 passe la réservation à `CONFIRMEE`.
4. Le patient a 3 heures d'ouverture pour retirer ses boîtes.

| Statut | Sens |
|---|---|
| `EN_ATTENTE` | Demande envoyée |
| `CONFIRMEE` | Boîtes mises de côté |
| `RETIREE` | Boîtes données au patient |
| `REFUSEE` | Refusée par la pharmacie, avec un motif |
| `ANNULEE` | Annulée par le patient ou la pharmacie, ou sans réponse à temps |
| `EXPIREE` | Confirmée mais non retirée à temps |

### 4.2 Réserver l'offre d'un fournisseur

![Offre d'un fournisseur](Diagrams/sequence-fournisseur.png)

L'administrateur valide d'abord le fournisseur. Les offres des laboratoires sont pour les pharmaciens, les offres solidaires pour les patients. La quantité de l'offre baisse automatiquement et le fournisseur est prévenu. Le stock de la pharmacie ne change pas : le pharmacien le met à jour quand il reçoit les boîtes.

Le fournisseur retrouve ces demandes dans sa page « Réservations reçues » : MS5 demande à MS6 les offres de la personne connectée, puis montre seulement les réservations de ces offres.

### 4.3 Médicament sur ordonnance

1. Le patient dépose son ordonnance (nom du médecin, date, photo ou PDF) dans MS4, puis la joint à sa réservation. Sans ordonnance, MS5 répond 409.
2. Le pharmacien lit le document, puis confirme ou refuse **la réservation**.
3. S'il confirme, MS5 envoie `ordonnance.acceptee` et MS4 passe l'ordonnance de `PENDING` à `VALIDATED`.
4. S'il refuse, il écrit le motif, que le patient reçoit. L'ordonnance reste en attente, car le refus peut venir du stock.

### 4.4 Supprimer un médicament ou un compte

Avant de supprimer un médicament, MS2 demande à MS3 si une pharmacie l'a encore en stock. Si oui, il répond 409. Si MS3 est arrêté, il répond 503.

Avant de supprimer un compte, MS1 demande à MS5 les réservations de ce patient. S'il en reste une en attente ou confirmée, il répond 409. Si MS5 est arrêté, il répond 503. Rien n'est donc supprimé sans vérification.

## 5. Microservice partagé : notifications en direct

Avant, le site devait redemander régulièrement s'il y avait du nouveau. Avec WebSocket, MS5 prévient tout de suite la pharmacie d'une nouvelle demande et le patient de la réponse.

1. Le site ouvre `/ws/notifications` par la Gateway.
2. Il envoie son jeton dans le premier message, pour ne pas l'écrire dans l'adresse.
3. MS5 vérifie le jeton et le compte. Sinon, il ferme la connexion.
4. À chaque notification enregistrée, MS5 l'envoie aux connexions concernées.

Si la connexion est coupée, le site se reconnecte et continue à relire les notifications régulièrement : aucune n'est perdue.

## 6. Erreurs

MS2, MS3, MS5 et MS6 répondent au format Problem Details (RFC 9457) :

```json
{ "title": "Conflict", "status": 409, "detail": "Stock insuffisant pour le médicament n° 5" }
```

| Code | Sens |
|---|---|
| 400 | Données invalides |
| 401 / 403 | Non connecté / non autorisé |
| 404 | Introuvable |
| 409 | Impossible dans l'état actuel (stock insuffisant, déjà réservé) |
| 503 | Un autre service est arrêté |

## 7. Docker

`docker compose up --build -d` lance les bases, RabbitMQ, Keycloak, Eureka, la Gateway, les six services, le site, Prometheus et Grafana.

| Point | Choix |
|---|---|
| Réseau | Un réseau `medlinks-network` ; les six services n'ouvrent aucun port sur le PC |
| Ordre de démarrage | `depends_on` avec `healthcheck` : un service attend que ses bases, RabbitMQ, Keycloak et Eureka soient prêts |
| Mots de passe | Dans `Backend/.env`, jamais envoyé sur Git |
| Données | Volumes : elles restent après un arrêt |
| Reprise | `restart: unless-stopped` |

## 8. Mesures

Prometheus lit MS3 et MS5 toutes les 10 secondes, Grafana affiche le tableau de bord.

## 9. API et tests

La documentation complète est sur http://localhost:8085/swagger-ui.html. Principales routes, par la Gateway :

| Service | Préfixe | Exemples |
|---|---|---|
| MS1 | `/user/api` | `POST /auth/login`, `POST /users`, `GET /users/me` |
| MS2 | `/api/medicines` | `GET /{id}/alternatives`, `PUT /{id}/retirer`, `DELETE /{id}` |
| MS3 | `/api/pharmacies` | `PATCH /{id}/validate`, `POST /{id}/stocks`, `GET /disponibilites` |
| MS4 | `/prescription-service/api/prescriptions` | `POST /`, `PUT /{id}`, `GET /{id}` |
| MS5 | `/api/reservations` | `POST /`, `POST /panier`, `PATCH /{id}`, `PATCH /{id}/remise`, `GET /offres/recues` |
| MS6 | `/approvisionnement-service/api` | `POST /offres`, `PATCH /fournisseurs/valider` |

- **Tests automatiques :** chaque service a des tests JUnit, dont 57 pour MS3, 55 pour MS5 et 21 pour MS4.
- **Postman :** [41 appels](MedLinks.postman_collection.json) qui déroulent les parcours ci-dessus et contrôlent les réponses.
- **GitHub Actions :** à chaque push, les tests, la construction du site et celle des images Docker sont relancés.

## 10. Limites et suites possibles

- Le statut national d'un médicament n'est pas calculé.
- Une offre reçue ne s'ajoute pas toute seule au stock de la pharmacie.
- Le contrôle contre le double clic et les notifications en direct sont prévus pour une seule instance de MS5.
- HTTPS, une application mobile et les SMS restent à ajouter.
