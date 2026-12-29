package org.example.medicineservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;

import java.util.Collection;
import java.util.List;
import java.util.Map;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        // Keycloak range les rôles dans realm_access.roles
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            Map<String, Object> access = jwt.getClaimAsMap("realm_access");
            if (access == null || !(access.get("roles") instanceof Collection<?> roles)) return List.of();
            return roles.stream()
                    .<GrantedAuthority>map(r -> new SimpleGrantedAuthority("ROLE_" + r))
                    .toList();
        });

        http.csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**",
                                "/actuator/health", "/actuator/info", "/error").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/medicines/**").permitAll()
                        // un fournisseur peut ajouter un médicament absent du catalogue, sans le modifier ni le supprimer
                        .requestMatchers(HttpMethod.POST, "/api/medicines").hasAnyRole("ADMIN", "FOURNISSEUR")
                        .anyRequest().hasRole("ADMIN"))
                .oauth2ResourceServer(o -> o
                        // la lecture est publique : un jeton expiré ne doit pas la faire échouer
                        .bearerTokenResolver(q -> HttpMethod.GET.matches(q.getMethod())
                                ? null : new DefaultBearerTokenResolver().resolve(q))
                        .jwt(j -> j.jwtAuthenticationConverter(converter)));
        return http.build();
    }
}