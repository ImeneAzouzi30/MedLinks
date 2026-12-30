package com.medlinks.prescription.messaging;

/** Envoyé par reservation-service : une réservation avec cette ordonnance vient d'être confirmée. */
public record OrdonnanceConfirmeeEvent(String ordonnanceId, String codeReservation) {}
