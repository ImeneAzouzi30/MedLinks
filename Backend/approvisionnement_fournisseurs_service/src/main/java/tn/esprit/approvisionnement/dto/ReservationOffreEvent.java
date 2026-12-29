package tn.esprit.approvisionnement.dto;

/**
 * Échangé avec MS5 : ReservationConfirmed, ReservationExpired, ReservationRefused.
 * reference identifie la réservation : un message rejoué est reconnu.
 */
public record ReservationOffreEvent(
        String type, String reference, Long offreId, int quantite, String compte, String medicamentNom) {}