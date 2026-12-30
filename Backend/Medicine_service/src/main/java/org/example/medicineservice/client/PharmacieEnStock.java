package org.example.medicineservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Ce que MS2 lit dans la réponse de pharmacy-service. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PharmacieEnStock(Long pharmacieId, String nom) {
}
