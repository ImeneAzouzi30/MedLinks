package org.example.medicineservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Ce que MS2 lit dans la réponse de pharmacy-service. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PharmacieDisponible(
        Long pharmacieId,
        String nom,
        String adresse,
        String ville,
        String telephone,
        Double latitude,
        Double longitude,
        boolean gardeActive,
        boolean ouverte
) {
}
