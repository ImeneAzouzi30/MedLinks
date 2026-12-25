package tn.esprit.user.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.user.entity.Role;
import tn.esprit.user.entity.User;

import java.util.List;
import java.util.Map;

@Service
public class KeycloakService {

    private final RestClient http = RestClient.create();

    @Value("${keycloak.url}")
    private String url;

    @Value("${keycloak.realm}")
    private String realm;

    @Value("${keycloak.client-id}")
    private String clientId;

    @Value("${keycloak.client-secret}")
    private String secret;

    @Value("${keycloak.admin-username}")
    private String adminUsername;

    @Value("${keycloak.admin-password}")
    private String adminPassword;

    // Ajoute le contenu à la requête, puis l'envoie
    private RestClient.ResponseSpec envoyer(RestClient.RequestBodySpec requete, Object contenu) {
        requete.body(contenu);
        return requete.retrieve();
    }

    private Map<?, ?> token(LinkedMultiValueMap<String, String> form) {
        form.add("client_id", clientId);
        form.add("client_secret", secret);
        try {
            RestClient.RequestBodySpec requete = http.post()
                    .uri(url + "/realms/" + realm + "/protocol/openid-connect/token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED);
            return envoyer(requete, form).body(Map.class);
        } catch (HttpClientErrorException e) {
            System.out.println("KEYCLOAK TOKEN ERREUR : " + e.getStatusCode() + " " + e.getResponseBodyAsString());
            throw e;
        }
    }

    public Map<?, ?> login(String email, String motDePasse) {
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "password");
        form.add("username", email);
        form.add("password", motDePasse);
        try {
            return token(form);
        } catch (HttpClientErrorException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Email ou mot de passe incorrect, ou compte bloqué");
        }
    }

    // Token administrateur : compte admin + client intégré admin-cli (realm master)
    private String adminToken() {
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "password");
        form.add("client_id", "admin-cli");
        form.add("username", adminUsername);
        form.add("password", adminPassword);
        try {
            RestClient.RequestBodySpec requete = http.post()
                    .uri(url + "/realms/master/protocol/openid-connect/token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED);
            Map<?, ?> reponse = envoyer(requete, form).body(Map.class);
            return "Bearer " + reponse.get("access_token");
        } catch (HttpClientErrorException e) {
            System.out.println("KEYCLOAK ADMIN TOKEN ERREUR : " + e.getStatusCode() + " " + e.getResponseBodyAsString());
            throw e;
        }
    }

    private String admin() {
        return url + "/admin/realms/" + realm;
    }

    private Map<String, Object> profil(User u) {
        return Map.of(
                "username", u.getEmail(),
                "email", u.getEmail(),
                "firstName", u.getPrenom(),
                "lastName", u.getNom(),
                "enabled", true,
                "emailVerified", true);
    }

    public String creer(User u) {
        try {
            RestClient.RequestBodySpec requete = http.post()
                    .uri(admin() + "/users")
                    .header("Authorization", adminToken())
                    .contentType(MediaType.APPLICATION_JSON);
            var reponse = envoyer(requete, profil(u)).toBodilessEntity();
            String path = reponse.getHeaders().getLocation().getPath();
            return path.substring(path.lastIndexOf('/') + 1);
        } catch (HttpClientErrorException e) {
            System.out.println("KEYCLOAK CREATION ERREUR : " + e.getStatusCode() + " " + e.getResponseBodyAsString());
            throw refus(e, "Le compte n'a pas pu être créé, vérifiez les informations");
        }
    }

    private ResponseStatusException refus(HttpClientErrorException e, String message) {
        return new ResponseStatusException(e.getStatusCode(), e.getStatusCode() == HttpStatus.CONFLICT
                ? "Cette adresse e-mail est déjà associée à un compte" : message);
    }

    public void changerMotDePasse(String id, String motDePasse) {
        RestClient.RequestBodySpec requete = http.put()
                .uri(admin() + "/users/" + id + "/reset-password")
                .header("Authorization", adminToken())
                .contentType(MediaType.APPLICATION_JSON);
        envoyer(requete, Map.of("type", "password", "value", motDePasse, "temporary", false))
                .toBodilessEntity();
    }

    public void donnerRole(String id, String role) {
        modifierRole(HttpMethod.POST, id, role);
    }

    // L'ancien rôle est retiré : sinon le token garderait ses droits
    public void changerRole(String id, Role ancien, Role nouveau) {
        donnerRole(id, nouveau.name());
        if (ancien == null) return;
        try {
            modifierRole(HttpMethod.DELETE, id, ancien.name());
        } catch (RuntimeException e) {
            modifierRole(HttpMethod.DELETE, id, nouveau.name());
            throw e;
        }
    }

    private void modifierRole(HttpMethod methode, String id, String role) {
        String token = adminToken();

        RestClient.RequestHeadersSpec<?> lecture = http.get().uri(admin() + "/roles/" + role);
        lecture.header("Authorization", token);
        Map<?, ?> r = lecture.retrieve().body(Map.class);

        RestClient.RequestBodySpec requete = http.method(methode)
                .uri(admin() + "/users/" + id + "/role-mappings/realm")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON);
        envoyer(requete, List.of(r)).toBodilessEntity();
    }

    // l'e-mail est l'identifiant : le realm doit autoriser sa modification (editUsernameAllowed)
    public void modifier(String id, User u) {
        RestClient.RequestBodySpec requete = http.put()
                .uri(admin() + "/users/" + id)
                .header("Authorization", adminToken())
                .contentType(MediaType.APPLICATION_JSON);
        try {
            envoyer(requete, profil(u)).toBodilessEntity();
        } catch (HttpClientErrorException e) {
            System.out.println("KEYCLOAK MODIFICATION ERREUR : " + e.getStatusCode() + " " + e.getResponseBodyAsString());
            // 401 et 403 viennent du compte administrateur de Keycloak, pas de la personne connectée
            if (e.getStatusCode() != HttpStatus.BAD_REQUEST && e.getStatusCode() != HttpStatus.CONFLICT) throw e;
            throw refus(e, "Keycloak a refusé cette modification, vérifiez les informations");
        }
    }

    public void supprimer(String id) {
        RestClient.RequestHeadersSpec<?> requete = http.delete().uri(admin() + "/users/" + id);
        requete.header("Authorization", adminToken());
        requete.retrieve().toBodilessEntity();
    }
    public void logout(String keycloakId) {
        try {
            RestClient.RequestBodySpec requete = http.post()
                    .uri(admin() + "/users/" + keycloakId + "/logout")
                    .header("Authorization", adminToken());
            requete.retrieve().toBodilessEntity();
        } catch (HttpClientErrorException e) {
            System.out.println("KEYCLOAK LOGOUT ERREUR : " + e.getStatusCode() + " " + e.getResponseBodyAsString());
            throw new ResponseStatusException(e.getStatusCode(), "Déconnexion impossible");
        }
    }
    public void envoyerLienReinitialisation(String id) {

        RestClient.RequestBodySpec requete = http.put()
                .uri(admin() + "/users/" + id + "/execute-actions-email")
                .header("Authorization", adminToken())
                .contentType(MediaType.APPLICATION_JSON);

        envoyer(requete, List.of("UPDATE_PASSWORD"))
                .toBodilessEntity();
    }
}