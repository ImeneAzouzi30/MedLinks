package tn.esprit.approvisionnement.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;
import lombok.*;
import tn.esprit.approvisionnement.entity.StatutValidation;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FournisseurDto {

    @NotBlank(message = "Le nom est obligatoire")
    @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
    private String nom;

    @NotNull(message = "Le type est obligatoire")
    private TypeFournisseur type;

    @NotBlank(message = "Le téléphone est obligatoire")
    @Pattern(regexp = "^(\\+216)?\\d{8}$", message = "Numéro de téléphone invalide")
    private String telephone;

    @NotBlank(message = "Le gouvernorat est obligatoire")
    private String gouvernorat;

    // lecture seule : ignorés s'ils sont envoyés par le client
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private StatutValidation statut = StatutValidation.EN_ATTENTE;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String motifRefus;
}