package tn.esprit.user.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;
import tn.esprit.user.config.TokenBlacklist;
import tn.esprit.user.dto.LoginRequest;
import tn.esprit.user.entity.User;
import tn.esprit.user.mapper.UserMapper;
import tn.esprit.user.repository.UserRepository;
import tn.esprit.user.service.KeycloakService;
import tn.esprit.user.dto.ForgotPasswordRequest;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final KeycloakService keycloak;
    private final UserRepository userRepository;
    private final TokenBlacklist blacklist;
    private final UserMapper mapper;

    public AuthController(KeycloakService keycloak, UserRepository userRepository,
                          TokenBlacklist blacklist, UserMapper mapper) {
        this.keycloak = keycloak;
        this.userRepository = userRepository;
        this.blacklist = blacklist;
        this.mapper = mapper;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginRequest request) {
        Map<?, ?> reponse = keycloak.login(request.email(), request.motDePasse());
        User user = userRepository.findByEmailIgnoreCase(request.email()).orElseThrow();
        return Map.of("token", reponse.get("access_token"), "utilisateur", mapper.toDto(user));
    }

    @SecurityRequirement(name = "bearer")
    @PostMapping("/logout")
    public Map<String, String> logout(@AuthenticationPrincipal Jwt jwt) {
        keycloak.logout(jwt.getSubject());
        blacklist.revoquer(jwt.getId(), jwt.getExpiresAt());
        return Map.of("message", "Déconnexion réussie");
    }

    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(
            @RequestBody ForgotPasswordRequest request) {

        String email = request.email();

        userRepository.findByEmailIgnoreCase(email)
                .ifPresent(user -> {
                    if (user.getKeycloakId() != null) {
                        try {
                            keycloak.envoyerLienReinitialisation(
                                    user.getKeycloakId());
                        } catch (RestClientException e) {
                            // le plus souvent : serveur d'e-mails absent de la configuration du realm
                            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                                    "L'e-mail n'a pas pu être envoyé, réessayez plus tard", e);
                        }
                    }
                });

        return Map.of("message",
                "Si ce compte existe, un email de réinitialisation sera envoyé.");
    }

}