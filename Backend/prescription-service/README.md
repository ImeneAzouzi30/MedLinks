# MS4 - Prescription Service (MedLinks)

Microservice de gestion des ordonnances médicales pour le projet universitaire **MedLinks**.

---

## 1. Caractéristiques techniques

* **Langage & Framework** : Java 17, Spring Boot 3.2.5
* **Base de données** : MongoDB (Port 27017, base `prescription_db`, collection `prescriptions`)
* **Annuaire de services** : Eureka Client (Port 8761, nom `prescription-service`)
* **Port du service** : `8084`
* **Documentation API** : Swagger UI / OpenAPI 3
* **Stockage de documents** : Répertoire local `./uploads` (PDF, JPEG, PNG <= 5 Mo)

---

## 2. Prérequis

* **JDK 17** ou supérieur installé et configuré (`JAVA_HOME`)
* **Maven 3.8+**
* **Docker & Docker Compose** (pour la base MongoDB)

---

## 3. Démarrage rapide

### Étape 1 : Lancer MongoDB avec Docker
À la racine du projet :
```bash
docker compose up -d
```
Cela démarre MongoDB 7 sur le port `27017`.

### Étape 2 : Compiler le projet
Dans le dossier `prescription-service` :
```bash
mvn clean package
```

### Étape 3 : Lancer le microservice
```bash
mvn spring-boot:run
```

Le service démarre sur le port **8084** et s'enregistre auprès du serveur Eureka sur `http://localhost:8761/eureka`.

---

## 4. URLs utiles

* **Swagger UI** : [http://localhost:8084/swagger-ui.html](http://localhost:8084/swagger-ui.html)
* **OpenAPI Docs (JSON)** : [http://localhost:8084/v3/api-docs](http://localhost:8084/v3/api-docs)
* **Actuator Health** : [http://localhost:8084/actuator/health](http://localhost:8084/actuator/health)
* **Tableau de bord Eureka** : [http://localhost:8761](http://localhost:8761)

---

## 5. Exemples de requêtes cURL

### 1. Créer une ordonnance (Rôle PATIENT)
```bash
curl -X POST http://localhost:8084/api/prescriptions \
  -H "X-User-Id: 1" \
  -H "X-User-Role: PATIENT" \
  -F "file=@ordonnance.pdf;type=application/pdf" \
  -F 'data={"doctorName":"Dr. Martin","issueDate":"2026-11-28","items":[{"medicineId":101,"prescribedQuantity":2,"durationInDays":14}]};type=application/json'
```

### 2. Consulter une ordonnance par ID
```bash
curl -X GET http://localhost:8084/api/prescriptions/VOTRE_ID \
  -H "X-User-Id: 1" \
  -H "X-User-Role: PATIENT"
```

### 3. Lister les ordonnances (Paginé)
```bash
curl -X GET "http://localhost:8084/api/prescriptions?page=0&size=10&status=PENDING" \
  -H "X-User-Id: 1" \
  -H "X-User-Role: PATIENT"
```

### 4. Consulter les ordonnances en attente (Rôle PHARMACIST)
```bash
curl -X GET http://localhost:8084/api/prescriptions/pending \
  -H "X-User-Id: 2" \
  -H "X-User-Role: PHARMACIST"
```

### 5. Télécharger le document d'une ordonnance
```bash
curl -X GET http://localhost:8084/api/prescriptions/VOTRE_ID/document \
  -H "X-User-Id: 1" \
  -H "X-User-Role: PATIENT" \
  --output document_telecharge.pdf
```

### 6. Statut pour appel interne (ex: Reservation Service)
```bash
curl -X GET http://localhost:8084/api/prescriptions/VOTRE_ID/status
```

### 7. Modifier une ordonnance PENDING (Rôle PATIENT)
```bash
curl -X PUT http://localhost:8084/api/prescriptions/VOTRE_ID \
  -H "X-User-Id: 1" \
  -H "X-User-Role: PATIENT" \
  -F 'data={"doctorName":"Dr. Martin Modifié","issueDate":"2026-11-28","items":[{"medicineId":101,"prescribedQuantity":3,"durationInDays":21}]};type=application/json'
```

### 8. Valider une ordonnance (Rôle PHARMACIST)
```bash
curl -X PATCH http://localhost:8084/api/prescriptions/VOTRE_ID/validate \
  -H "X-User-Id: 2" \
  -H "X-User-Role: PHARMACIST"
```

### 9. Rejeter une ordonnance avec motif (Rôle PHARMACIST)
```bash
curl -X PATCH http://localhost:8084/api/prescriptions/VOTRE_ID/reject \
  -H "X-User-Id: 2" \
  -H "X-User-Role: PHARMACIST" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Document illisible ou signature manquante"}'
```

### 10. Supprimer une ordonnance PENDING (Rôle PATIENT)
```bash
curl -X DELETE http://localhost:8084/api/prescriptions/VOTRE_ID \
  -H "X-User-Id: 1" \
  -H "X-User-Role: PATIENT"
```
