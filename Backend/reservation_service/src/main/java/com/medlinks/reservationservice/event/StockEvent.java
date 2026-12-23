package com.medlinks.reservationservice.event;

// reçu de Pharmacy_service
// type : StockReserved | StockRefused | StockReleased | StockCollected
public record StockEvent(
        String type, String codeReservation, Long pharmacieId, Long medicamentId, int quantite) {}
