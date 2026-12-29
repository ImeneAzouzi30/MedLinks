package tn.esprit.approvisionnement.dto;

/** Publié par MS6 : OffrePubliee ou OffreEpuisee. eventId évite de notifier deux fois. */
public record OffreEvent(
        String eventId, String type, Long offreId, String medicamentNom,
        String fournisseurCompte, String fournisseurNom, String typeFournisseur) {}