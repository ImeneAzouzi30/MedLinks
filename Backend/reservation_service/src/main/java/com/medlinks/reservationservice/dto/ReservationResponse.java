package com.medlinks.reservationservice.dto;

import com.medlinks.reservationservice.entity.StatutReservation;
import java.time.LocalDateTime;

public record ReservationResponse(
        Long id, String code, String panier, Long userId, String nomClient,
        Long pharmacieId, Long medicamentId, int quantite, String ordonnanceId,
        StatutReservation statut, boolean stockBloque,
        boolean confirmationEnCours, String motifRefus,
        LocalDateTime dateCreation, LocalDateTime dateExpiration,
        LocalDateTime dateLimiteRetrait, LocalDateTime dateRetrait,
        boolean masquee) {}
