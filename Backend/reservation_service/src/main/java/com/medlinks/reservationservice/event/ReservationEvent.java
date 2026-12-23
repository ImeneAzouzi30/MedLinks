package com.medlinks.reservationservice.event;

// envoyé à Pharmacy_service
// type : ReservationCreated | ReservationRejected | ReservationCancelled | ReservationExpired | ReservationCollected
public record ReservationEvent(
        String type, String codeReservation, Long pharmacieId, Long medicamentId, int quantite) {}
