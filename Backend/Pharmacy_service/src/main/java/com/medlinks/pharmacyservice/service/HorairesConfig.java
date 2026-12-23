package com.medlinks.pharmacyservice.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.time.Clock;
import java.time.LocalTime;
import java.time.ZoneId;

@Configuration
public class HorairesConfig {

    // horloge injectable : les tests la remplacent par une heure fixe
    @Bean
    public Clock horloge(@Value("${pharmacie.fuseau}") String fuseau) {
        return Clock.system(ZoneId.of(fuseau));
    }

    @Bean
    public Horaires horaires(@Value("${pharmacie.jour.debut}") String debut,
                             @Value("${pharmacie.jour.fin}") String fin,
                             @Value("${garde.expiration.auto}") boolean expirationAuto) {
        return new Horaires(LocalTime.parse(debut), LocalTime.parse(fin), expirationAuto);
    }

    public record Horaires(LocalTime debutJour, LocalTime finJour, boolean expirationAuto) {}
}
