package com.medlinks.reservationservice.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.time.Clock;
import java.time.ZoneId;

@Configuration
public class ReservationConfig {

    // horloge injectable : les tests la remplacent par une heure fixe
    @Bean
    public Clock horloge(@Value("${reservation.fuseau}") String fuseau) {
        return Clock.system(ZoneId.of(fuseau));
    }
}
