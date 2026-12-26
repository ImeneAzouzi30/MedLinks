package tn.esprit.approvisionnement.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.*;
import tn.esprit.approvisionnement.entity.StatutOffre;

import java.math.BigDecimal;
import java.time.LocalDate;


@AllArgsConstructor
@Getter @Setter @NoArgsConstructor
public class OffreDto {
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Long id;
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String fournisseurNom;

    @NotNull
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private Long medicamentId;          // valeur du choix dans la liste

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String medicamentNom;
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String dosage;
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String forme;

    @NotNull @Min(1)
    private Integer quantiteDisponible;
    @NotNull @DecimalMin("0.0")
    private BigDecimal prixUnitaire;
    @NotNull @Future
    private LocalDate dateExpiration;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private StatutOffre statut;
}