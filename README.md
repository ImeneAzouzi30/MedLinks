# MedLinks

MedLinks aide les patients à trouver un médicament disponible, à le réserver dans une pharmacie et à le retirer sur place. Les pharmacies y gèrent leur stock et s'approvisionnent auprès des fournisseurs.

Mini-projet « Applications Web Distribuées », 2026 / 2027.

- [Dossier technique](Documentation/Dossier_Technique.md)
- [Diagramme d'architecture](Documentation/Diagrams/architecture-finale.png)
- [Collection Postman](Documentation/MedLinks.postman_collection.json)
- [Export du realm Keycloak](Documentation/realm-projet-web.json)

## Équipe

| Membre | Microservice | Base |
|---|---|---|
| Mrabet Zeineb | MS1 `user_service` : comptes et connexion | PostgreSQL |
| Zairi Rania | MS2 `Medicine_service` : catalogue des médicaments | MySQL |
| Azouzi Imene | MS3 `Pharmacy_service` : pharmacies et stocks | MySQL |
| Mhadhebi Amira | MS4 `prescription-service` : ordonnances | MongoDB |
| Derbel Khadija | MS6 `approvisionnement_fournisseurs_service` : fournisseurs et offres | PostgreSQL |
| Microservice partagé | MS5 `reservation_service` : réservations et notifications en direct (WebSocket) | MySQL |

L'équipe porte aussi la Gateway, Eureka, Keycloak, Docker et le site Angular.

## Lancer le projet

Il faut seulement Docker Desktop (prévoir environ 8 Go de mémoire libre).

1. Copier `Backend/.env.example` en `Backend/.env`, puis remplir chaque valeur avec des lettres et des chiffres. `SITE_ADMIN_PASSWORD` doit avoir 8 caractères au moins.
2. Démarrer :

   ```
   cd Backend
   docker compose up --build -d
   ```

3. Attendre que `docker compose ps` affiche `healthy`, puis ouvrir http://localhost:4200

Au premier démarrage, les bases, le realm Keycloak et le compte administrateur sont créés tout seuls.

| Commande (dans `Backend`) | Effet |
|---|---|
| `docker compose ps` | État des services |
| `docker compose stop` | Tout arrêter, en gardant les données |
| `docker compose up -d` | Relancer |
| `docker compose down -v` | Tout supprimer, **données comprises** |

Si une variable du même nom existe déjà dans Windows (par exemple `KEYCLOAK_ADMIN_PASSWORD`), Docker l'utilise à la place de celle du fichier `.env`.

## Adresses et ports

| Adresse | Rôle |
|---|---|
| http://localhost:4200 | Site MedLinks |
| http://localhost:8085 | API Gateway, seule entrée vers les services |
| http://localhost:8085/swagger-ui.html | Documentation des six API, à choisir dans la liste |
| http://localhost:8762 | Eureka |
| http://localhost:8180 | Keycloak |
| http://localhost:15673 | RabbitMQ (compte `medlinks`) |
| http://localhost:3000 | Grafana |
| http://localhost:9090 | Prometheus |

Les microservices ne sont pas joignables directement. Dans le réseau Docker, ils utilisent ces ports :

| Service | Nom dans Eureka | Port |
|---|---|---|
| MS1 Utilisateurs | `user` | 8089 |
| MS2 Médicaments | `medicine-service` | 8092 |
| MS3 Pharmacies | `pharmacy-service` | 8084 |
| MS4 Ordonnances | `prescription-service` | 8087 |
| MS5 Réservations | `reservation-service` | 8086 |
| MS6 Approvisionnement | `approvisionnement-service` | 8083 |

## Comptes de test

| Rôle | Compte | Mot de passe |
|---|---|---|
| ADMIN | `admin@medlinks.tn`, créé au premier démarrage | valeur de `SITE_ADMIN_PASSWORD` dans `Backend/.env` |
| PHARMACIEN, PATIENT, FOURNISSEUR | créés par la collection Postman ou par l'inscription sur le site | choisi à la création |

## Tester les API avec Postman

1. Importer `Documentation/MedLinks.postman_collection.json`.
2. Dans l'onglet *Variables* de la collection, mettre le mot de passe de l'administrateur dans `adminMotDePasse`.
3. Lancer la collection dans l'ordre avec *Run*. Elle crée ses propres comptes, puis déroule le scénario complet : pharmacie validée, stock, réservation confirmée, ordonnance validée, offre d'un fournisseur, et les erreurs 401, 403, 404 et 409.

Les exemples à copier dans Swagger sont dans `Documentation/exemples-swagger-pharmacie.txt` et `Documentation/exemples-swagger-reservation.txt`.

## Écarts par rapport à la conception de la validation 1

| Prévu | Réalisé | Raison |
|---|---|---|
| PostgreSQL pour tous les services | PostgreSQL (MS1, MS6), MySQL (MS2, MS3, MS5), MongoDB (MS4) | Une base par service, choisie par chaque responsable ; une ordonnance et ses lignes forment un seul document MongoDB |
| PostGIS pour la distance | Latitude et longitude en base, distance calculée par le site | Suffisant pour le nombre de pharmacies du projet |
| JWT créé et vérifié par MS1 | JWT créé par Keycloak et vérifié par chaque service | Keycloak est imposé ; un service reste protégé même si on contourne la Gateway |
| Serveur de configuration | Variables d'environnement dans Docker Compose | Un seul endroit à régler, un composant de moins à lancer |
| Stock diminué à la création de la réservation | Stock bloqué quand le pharmacien confirme | Une demande sans réponse n'immobilise plus de boîtes |
| MS5 attend l'événement `PrescriptionValidated` | MS5 vérifie l'ordonnance avec OpenFeign ; quand la réservation est confirmée, il envoie `ordonnance.acceptee` et MS4 valide l'ordonnance | Le pharmacien décide une seule fois, sur la réservation |
| Statut national recalculé avec `StockStatusChanged` | Non réalisé ; la disponibilité est lue dans chaque pharmacie | Priorité donnée au parcours de réservation |
| Stock de la pharmacie augmenté par `OffreReservee` | Non réalisé ; le pharmacien met son stock à jour à la réception | Une offre réservée n'est pas encore livrée |
| HTTPS | HTTP | Démonstration sur un seul poste |

Ajouts : notifications en direct (WebSocket), alerte quand un médicament revient en stock, panier de plusieurs médicaments, page « Réservations reçues » du fournisseur, contrôle des réservations avant de supprimer un compte, contrôle du stock avant de supprimer un médicament, tableau de bord Grafana, tests et images Docker construits à chaque push par GitHub Actions.

## Organisation du dépôt

```
Backend/         microservices, Eureka, Gateway, docker-compose.yml
Frontend/        site Angular
Documentation/   dossier technique, diagrammes, Postman, realm, présentation
```
