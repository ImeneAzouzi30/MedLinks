package tn.esprit.approvisionnement.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.esprit.approvisionnement.entity.StatutOffre;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class OffreDto {
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Long id;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String fournisseurNom;

    // sert à montrer à chaque rôle les offres qui le concernent
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private TypeFournisseur typeFournisseur;

    // le nom choisi dans la liste : seul lien visible avec le service médicament
    @NotBlank(message = "Choisissez un médicament")
    private String medicamentNom;

    @NotNull @Min(1)
    private Integer quantiteDisponible;

    @NotNull @DecimalMin("0.0")
    private BigDecimal prixUnitaire;

    @NotNull @Future
    private LocalDate dateExpiration;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private StatutOffre statut;
}