package com.medlinks.pharmacyservice.event;

// reçu de Reservation_service
// type : ReservationCreated | ReservationRejected | ReservationCancelled | ReservationExpired | ReservationCollected
public record ReservationEvent(
        String type, String codeReservation, Long pharmacieId, Long medicamentId, int quantite) {}
