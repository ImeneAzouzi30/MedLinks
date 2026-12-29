package com.medlinks.reservationservice.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Vue de suivi admin, sans identifiant de compte ni référence interne. */
public record ReservationOffreAdminResponse(
        Long id,
        Long offreId,
        String medicamentNom,
        String fournisseurNom,
        BigDecimal prixUnitaire,
        int quantite,
        boolean annulee,
        boolean refusee,
        LocalDateTime dateCreation
) {}
