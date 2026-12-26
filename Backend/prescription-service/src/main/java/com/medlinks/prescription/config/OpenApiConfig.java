package com.medlinks.prescription.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI prescriptionOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Prescription Service API")
                        .description("Microservice de gestion des ordonnances médicales - MedLinks")
                        .version("1.0.0")
                        .contact(new Contact().name("Équipe MedLinks")));
    }
}
