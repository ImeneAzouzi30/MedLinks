package com.medlinks.reservationservice.dto;

import com.medlinks.reservationservice.entity.StatutReservation;
import java.util.List;

/** Chiffres du tableau de bord administrateur ; un panier compte pour une réservation. */
public record StatistiquesResponse(long total, List<ParStatut> parStatut, List<Demande> plusDemandes) {
    public record ParStatut(StatutReservation statut, long nombre) {}
    public record Demande(Long medicamentId, long reservations, long boites) {}
}
