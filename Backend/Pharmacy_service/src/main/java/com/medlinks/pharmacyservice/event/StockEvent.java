package com.medlinks.pharmacyservice.event;

// envoyé à Reservation_service
// type : StockReserved | StockRefused | StockReleased
public record StockEvent(
        String type, String codeReservation, Long pharmacieId, Long medicamentId, int quantite) {}
