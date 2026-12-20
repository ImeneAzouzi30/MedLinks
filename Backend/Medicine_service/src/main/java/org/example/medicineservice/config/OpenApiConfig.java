package org.example.medicineservice.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI medicineOpenApi(@Value("${server.port:8082}") String port) {
        return new OpenAPI()
                .info(new Info()
                        .title("Medicine Service API (MS2)")
                        .version("1.0.0")
                        .description("Référentiel des médicaments et de leurs médicaments de substitution."))
                .servers(List.of(new Server().url("http://localhost:" + port).description("Local")));
    }
}