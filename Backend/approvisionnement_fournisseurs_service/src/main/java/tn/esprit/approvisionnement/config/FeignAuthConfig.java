package tn.esprit.approvisionnement.config;

import feign.RequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Configuration
public class FeignAuthConfig {

    // transmet le token de l'utilisateur connecté au service médicament
    @Bean
    RequestInterceptor transmettreToken() {
        return requete -> {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributs) {
                String token = attributs.getRequest().getHeader(HttpHeaders.AUTHORIZATION);
                if (token != null) {
                    requete.header(HttpHeaders.AUTHORIZATION, token);
                }
            }
        };
    }
}