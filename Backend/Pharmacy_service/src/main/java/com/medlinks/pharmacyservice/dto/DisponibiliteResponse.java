package com.medlinks.pharmacyservice.dto;

import com.medlinks.pharmacyservice.entity.TypePharmacie;
import java.time.DayOfWeek;
import java.time.LocalTime;

// vue destinée au client : la quantité exacte n'est pas communiquée
public record DisponibiliteResponse(
        Long pharmacieId, String nom, String adresse, String ville, String telephone,
        Double latitude, Double longitude,
        TypePharmacie typePharmacie, boolean gardeActive, String libelle,
        LocalTime heureOuverture, LocalTime heureFermeture, DayOfWeek jourRepos, boolean ouverte) {}
