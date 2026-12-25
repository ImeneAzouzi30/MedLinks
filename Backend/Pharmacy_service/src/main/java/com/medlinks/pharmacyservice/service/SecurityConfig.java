package com.medlinks.pharmacyservice.service;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/** Le catalogue est public ; les pièces, dossiers, notifications et alertes non. Toute modification d'une pharmacie demande un jeton. */
@Configuration
public class SecurityConfig {
    private static final Pattern PRIVE = Pattern.compile("^/api/pharmacies/(alertes|[^/]+/(pieces|dossier|notifications))(/|$)");

    @Bean
    public SecurityFilterChain securite(HttpSecurity http, AccesPharmacie acces) throws Exception {
        http.csrf(c -> c.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(r -> r
                        .requestMatchers("/api/pharmacies/alertes/demandes").hasAnyRole("ADMIN", "PHARMACIEN")
                        // le client de l'alerte est vérifié par le contrôleur
                        .requestMatchers("/api/pharmacies/alertes", "/api/pharmacies/alertes/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/pharmacies/{id:[0-9]+}/pieces/**",
                                "/api/pharmacies/{id:[0-9]+}/dossier/**", "/api/pharmacies/{id:[0-9]+}/notifications/**")
                        .access((qui, demande) -> new AuthorizationDecision(
                                acces.peutGerer(qui.get(), Long.valueOf(demande.getVariables().get("id")))))
                        .requestMatchers(HttpMethod.GET, "/**").permitAll()
                        .requestMatchers(HttpMethod.PATCH, "/api/pharmacies/{id}/validate", "/api/pharmacies/{id}/proprietaire").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/pharmacies/{id}").hasRole("ADMIN")
                        // le compte annoncé dans la demande est vérifié par le contrôleur
                        .requestMatchers(HttpMethod.POST, "/api/pharmacies").hasAnyRole("ADMIN", "PHARMACIEN")
                        .requestMatchers("/api/pharmacies/{id:[0-9]+}", "/api/pharmacies/{id:[0-9]+}/**")
                        .access((qui, demande) -> new AuthorizationDecision(
                                acces.peutGerer(qui.get(), Long.valueOf(demande.getVariables().get("id")))))
                        .requestMatchers("/error").permitAll()
                        .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o
                        .bearerTokenResolver(SecurityConfig::lireJeton)
                        .jwt(j -> j.jwtAuthenticationConverter(roles()))
                        .authenticationEntryPoint((q, r, e) -> refuser(r, 401, "Connectez-vous pour continuer")))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((q, r, x) -> refuser(r, 401, "Connectez-vous pour continuer"))
                        .accessDeniedHandler((q, r, x) -> refuser(r, 403, "Votre compte ne permet pas cette action")));
        return http.build();
    }

    private static boolean lecturePublique(HttpServletRequest q) {
        return HttpMethod.GET.matches(q.getMethod()) && !PRIVE.matcher(q.getRequestURI()).find();
    }

    // un jeton expiré ne doit pas faire échouer une lecture publique
    private static String lireJeton(HttpServletRequest q) {
        return lecturePublique(q) ? null : new DefaultBearerTokenResolver().resolve(q);
    }

    // rôles Keycloak : ADMIN devient ROLE_ADMIN, comme dans user_service
    private JwtAuthenticationConverter roles() {
        JwtAuthenticationConverter c = new JwtAuthenticationConverter();
        c.setJwtGrantedAuthoritiesConverter(SecurityConfig::lireRoles);
        return c;
    }

    private static Collection<GrantedAuthority> lireRoles(Jwt jeton) {
        Map<String, Object> realm = jeton.getClaim("realm_access");
        if (realm == null || !(realm.get("roles") instanceof Collection<?> roles)) return List.of();
        return roles.stream().<GrantedAuthority>map(r -> new SimpleGrantedAuthority("ROLE_" + r)).toList();
    }

    private static void refuser(HttpServletResponse r, int statut, String message) throws IOException {
        r.setStatus(statut);
        r.setContentType(MediaType.APPLICATION_JSON_VALUE);
        r.setCharacterEncoding(StandardCharsets.UTF_8.name());
        r.getWriter().write("{\"status\":" + statut + ",\"message\":\"" + message + "\"}");
    }
}
