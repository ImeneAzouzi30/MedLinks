package com.medlinks.pharmacyservice.service;

import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Documentation Swagger : toutes les erreurs ont le même format, avec un exemple. */
@Configuration
public class OpenApiConfig {
    @Bean
    public OpenApiCustomizer erreurs() {
        return api -> {
            api.getComponents().addSchemas("Erreur", new ObjectSchema()
                    .description("Erreur au format Problem Details (RFC 9457)")
                    .addProperty("type", new StringSchema())
                    .addProperty("title", new StringSchema().description("Nom du code HTTP"))
                    .addProperty("status", new IntegerSchema().description("Code HTTP"))
                    .addProperty("detail", new StringSchema().description("Explication"))
                    .addProperty("message", new StringSchema().description("Même texte que detail, lu par le site")));
            api.getPaths().forEach((chemin, p) -> p.readOperationsMap().forEach((methode, o) -> completer(chemin, methode, o)));
        };
    }

    private void completer(String chemin, PathItem.HttpMethod methode, Operation o) {
        ApiResponses reponses = o.getResponses();
        if (SecurityConfig.lecturePublique(methode.name(), chemin)) {
            o.setSecurity(List.of()); // pas de cadenas : lecture sans jeton
        } else {
            reponses.putIfAbsent("401", new ApiResponse().description("Connectez-vous pour continuer"));
            reponses.putIfAbsent("403", new ApiResponse().description("Votre compte ne permet pas cette action"));
        }
        reponses.forEach((code, r) -> {
            if (code.startsWith("4") || code.startsWith("5")) r.setContent(exemple(Integer.parseInt(code), r.getDescription()));
        });
    }

    private Content exemple(int code, String message) {
        Map<String, Object> corps = new LinkedHashMap<>();
        corps.put("type", "about:blank");
        corps.put("title", HttpStatus.valueOf(code).getReasonPhrase());
        corps.put("status", code);
        corps.put("detail", message);
        corps.put("message", message);
        return new Content().addMediaType("application/problem+json",
                new MediaType().schema(new Schema<>().$ref("#/components/schemas/Erreur")).example(corps));
    }
}
