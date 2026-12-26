package tn.esprit.approvisionnement.config;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI approOpenApi(@Value("${server.port:8086}") String port) {
        return new OpenAPI()
                .info(new Info()
                        .title("approvisionnement-service")
                        .version("1.0.0")
                        .description("REST API to manage fournisseurs  and their offers " )
                        .contact(new Contact().name("Badia Abouhdid")))
                .servers(List.of(new Server().url("/").description("Local")));
    }
}
