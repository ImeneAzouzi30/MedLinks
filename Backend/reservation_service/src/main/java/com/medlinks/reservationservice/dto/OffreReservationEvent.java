package com.medlinks.reservationservice.dto;

/** Échangé avec MS6 : ReservationConfirmed, ReservationExpired, ReservationRefused. */
public record OffreReservationEvent(
        String type, String reference, Long offreId, int quantite, String compte, String medicamentNom) {}