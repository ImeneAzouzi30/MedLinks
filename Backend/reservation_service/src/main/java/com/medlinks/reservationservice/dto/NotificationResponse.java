package com.medlinks.reservationservice.dto;

import com.medlinks.reservationservice.entity.TypeNotification;
import java.time.LocalDateTime;

public record NotificationResponse(
        Long id, TypeNotification type, String codeReservation, Long medicamentId, int quantite, int nombre,
        String motif, LocalDateTime date, boolean lue) {}
