package tn.esprit.approvisionnement.config;

import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@Configuration
public class SecurityConfig {

    private static final String FOURNISSEUR = "FOURNISSEUR";
    private static final String ADMIN = "ADMIN";

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        // API sans session ni cookie : la protection CSRF n'est pas nécessaire
        http.csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**",
                                "/v3/api-docs/**", "/error").permitAll()
                        // ---- fournisseurs ----
                        // le fournisseur connecté gère uniquement son propre profil
                        .requestMatchers("/api/fournisseurs/me").hasRole(FOURNISSEUR)
                        .requestMatchers(HttpMethod.POST, "/api/fournisseurs/ajout").hasRole(FOURNISSEUR)
                        // validation et désactivation : administrateur seulement
                        .requestMatchers(HttpMethod.PATCH, "/api/fournisseurs/valider",
                                "/api/fournisseurs/desactiver").hasRole(ADMIN)
                        // liste et recherches : tous les rôles sauf fournisseur
                        .requestMatchers(HttpMethod.GET, "/api/fournisseurs/show",
                                "/api/fournisseurs/search/**")
                        .hasAnyRole(ADMIN, "PATIENT", "PHARMACIEN", "RESPONSABLE_PHARMACIE")
                        .requestMatchers("/api/fournisseurs/**").denyAll()
                        // ---- offres ----
                        // le fournisseur connecté : sa liste et le choix des médicaments
                        .requestMatchers(HttpMethod.GET, "/api/offres/mes-offres",
                                "/api/offres/medicaments").hasRole(FOURNISSEUR)
                        // consultation : visiteur compris, sauf fournisseur
                        .requestMatchers(HttpMethod.GET, "/api/offres", "/api/offres/**")
                        .access((authentication, contexte) -> new AuthorizationDecision(
                                authentication.get().getAuthorities().stream()
                                        .noneMatch(a -> "ROLE_FOURNISSEUR".equals(a.getAuthority()))))
                        // stock réservé ou rendu, appelé par le service réservation (clé vérifiée en plus)
                        .requestMatchers(HttpMethod.POST, "/api/offres/stock/**")
                        .hasAnyRole("PATIENT", "PHARMACIEN", "RESPONSABLE_PHARMACIE")
                        // créer, modifier, changer le statut, supprimer
                        .requestMatchers("/api/offres/**").hasRole(FOURNISSEUR)
                        .anyRequest().authenticated())
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(convertisseur())));
        return http.build();
    }

    // vérifie la signature et l'émetteur du token (Keycloak n'est appelé qu'à la première requête)
    @Bean
    JwtDecoder jwtDecoder(
            @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri:http://localhost:8180/realms/projet-web}")
            String issuer) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withJwkSetUri(issuer + "/protocol/openid-connect/certs")
                .build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuer));
        return decoder;
    }

    // rôles Keycloak (realm_access.roles) -> ROLE_FOURNISSEUR, ROLE_ADMIN...
    private JwtAuthenticationConverter convertisseur() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            List<GrantedAuthority> autorites = new ArrayList<>();
            Map<String, Object> realm = jwt.getClaim("realm_access");
            if (realm != null && realm.get("roles") instanceof Collection<?> roles) {
                for (Object r : roles) {
                    autorites.add(new SimpleGrantedAuthority("ROLE_" + r));
                }
            }
            return autorites;
        });
        return converter;
    }
}