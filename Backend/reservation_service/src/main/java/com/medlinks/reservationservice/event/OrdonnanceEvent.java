package com.medlinks.reservationservice.event;

// envoyé à prescription-service quand la réservation est confirmée
public record OrdonnanceEvent(String ordonnanceId, String codeReservation) {}
