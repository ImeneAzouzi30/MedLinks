package com.medlinks.reservationservice.service;

import org.springframework.http.HttpStatus;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/** Tout demande un jeton ; AccesReservation vérifie ensuite à qui est la réservation. */
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securite(HttpSecurity http) throws Exception {
        http.csrf(c -> c.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(r -> r
                        .requestMatchers("/error", "/actuator/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        // jeton vérifié par NotificationDirecte, dans le premier message
                        .requestMatchers("/ws/notifications").permitAll()
                        .anyRequest().authenticated())
                .oauth2ResourceServer(o -> o
                        .jwt(j -> j.jwtAuthenticationConverter(roles()))
                        .authenticationEntryPoint((q, r, e) -> refuser(r, 401, "Connectez-vous pour continuer")))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((q, r, x) -> refuser(r, 401, "Connectez-vous pour continuer"))
                        .accessDeniedHandler((q, r, x) -> refuser(r, 403, "Votre compte ne permet pas cette action")));
        return http.build();
    }

    // rôles Keycloak : ADMIN devient ROLE_ADMIN, comme dans user_service
    static JwtAuthenticationConverter roles() {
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
        r.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        r.setCharacterEncoding(StandardCharsets.UTF_8.name());
        r.getWriter().write("""
                {"type":"about:blank","title":"%s","status":%d,"detail":"%s","message":"%s"}"""
                .formatted(HttpStatus.valueOf(statut).getReasonPhrase(), statut, message, message));
    }
}
