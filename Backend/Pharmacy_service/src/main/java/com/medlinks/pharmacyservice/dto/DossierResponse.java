package com.medlinks.pharmacyservice.dto;

import java.time.LocalDateTime;

// réservé au pharmacien et à l'administrateur : contient des données personnelles
public record DossierResponse(
        PharmacieResponse pharmacie, PharmacienRequest pharmacien,
        LocalDateTime dateDemande, LocalDateTime dateDecision) {}
