package com.medlinks.reservationservice.dto;

import com.medlinks.reservationservice.entity.ReservationOffre;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Ce que le fournisseur voit d'une réservation : le nom du client, jamais son identifiant de compte. */
public record ReservationOffreRecueResponse(
        @Schema(example = "3") Long id,
        @Schema(example = "12") Long offreId,
        @Schema(description = "Patient ou pharmacien ; null pour une ancienne réservation", example = "Sarra Ben Ali") String nomClient,
        @Schema(example = "Panadol 500 mg") String medicamentNom,
        @Schema(example = "2") int quantite,
        @Schema(description = "0 pour un don", example = "0") BigDecimal prixUnitaire,
        boolean annulee,
        boolean refusee,
        LocalDateTime dateCreation
) {
    public static ReservationOffreRecueResponse de(ReservationOffre r) {
        return new ReservationOffreRecueResponse(r.getId(), r.getOffreId(), r.getNomClient(), r.getMedicamentNom(),
                r.getQuantite(), r.getPrixUnitaire(), r.isAnnulee(), r.isRefusee(), r.getDateCreation());
    }
}
