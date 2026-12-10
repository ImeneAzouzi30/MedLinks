package com.medlinks.pharmacyservice.dto;

import com.medlinks.pharmacyservice.entity.StatutPharmacie;

public record PharmacieResponse(
        Long id, String nom, String adresse, String ville, String telephone,
        Double latitude, Double longitude, boolean deGarde,
        StatutPharmacie statut, String motifRejet, Long proprietaireId) {}
