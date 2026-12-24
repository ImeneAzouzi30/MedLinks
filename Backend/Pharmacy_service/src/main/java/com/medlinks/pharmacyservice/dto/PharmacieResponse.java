package com.medlinks.pharmacyservice.dto;

import com.medlinks.pharmacyservice.entity.StatutPharmacie;
import com.medlinks.pharmacyservice.entity.TypePharmacie;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record PharmacieResponse(
        Long id, String nom, String adresse, String ville, String telephone,
        Double latitude, Double longitude,
        TypePharmacie typePharmacie, boolean gardeActive, LocalDateTime gardeExpireLe, String libelle,
        StatutPharmacie statut, String motifRejet, boolean dejaValidee, Long proprietaireId, boolean actif,
        LocalTime heureOuverture, LocalTime heureFermeture, DayOfWeek jourRepos, boolean ouverte) {}
