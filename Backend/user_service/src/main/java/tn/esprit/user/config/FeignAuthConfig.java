package tn.esprit.user.config;

import feign.RequestInterceptor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Configuration
public class FeignAuthConfig {

    private static final Logger log = LoggerFactory.getLogger(FeignAuthConfig.class);

    @Bean
    public RequestInterceptor authInterceptor() {
        return template -> {
            String auth = null;
            if (RequestContextHolder.getRequestAttributes()
                    instanceof ServletRequestAttributes attrs) {
                auth = attrs.getRequest().getHeader(HttpHeaders.AUTHORIZATION);
            }
            log.info("Appel Feign, token transmis : {}", auth != null);
            if (auth != null) {
                template.header(HttpHeaders.AUTHORIZATION, auth);
            }
        };
    }
}