package tn.esprit.approvisionnement.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI approOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("approvisionnement-service")
                        .version("1.0.0")
                        .description("REST API to manage fournisseurs and their offers"))
                .components(new Components().addSecuritySchemes("bearer",
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearer"))
                .servers(List.of(
                        new Server().url("/approvisionnement-service").description("Via le gateway")));
    }

    /** Documente les codes d'erreur et leur format Problem Details sur toutes les opérations. */
    @Bean
    public OpenApiCustomizer codesDErreur() {
        return api -> {
            Schema<?> probleme = new ObjectSchema()
                    .addProperty("title", new StringSchema().example("Conflict"))
                    .addProperty("status", new Schema<Integer>().type("integer").example(409))
                    .addProperty("detail", new StringSchema().example("Vous avez déjà un profil fournisseur"))
                    .addProperty("instance", new StringSchema().example("/api/fournisseurs/ajout"));
            api.getComponents().addSchemas("ProblemDetail", probleme);

            Map<String, String> codes = new LinkedHashMap<>();
            codes.put("400", "Données invalides");
            codes.put("401", "Jeton absent ou expiré");
            codes.put("403", "Rôle non autorisé");
            codes.put("404", "Ressource introuvable");
            codes.put("409", "Conflit avec l'état actuel");
            codes.put("502", "Réponse illisible d'un autre service");
            codes.put("503", "Service distant indisponible");

            api.getPaths().forEach((url, chemin) -> chemin.readOperations().forEach(operation ->
                    codes.forEach((code, texte) -> {
                        // 502 et 503 : seules les offres appellent un autre microservice
                        if (code.startsWith("5") && !url.contains("/offres")) return;
                        // ne remplace pas une description déjà écrite dans le contrôleur
                        operation.getResponses().putIfAbsent(code, new ApiResponse()
                                .description(texte)
                                .content(new Content().addMediaType("application/problem+json",
                                        new MediaType().schema(new Schema<>().$ref("#/components/schemas/ProblemDetail")))));
                    })));
        };
    }
}