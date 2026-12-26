package tn.esprit.approvisionnement.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
public class OffreModificationDto {
    @NotNull @Min(1)
    private Integer quantiteDisponible;
    @NotNull
    @DecimalMin("0.0")
    private BigDecimal prixUnitaire;
    @NotNull @Future
    private LocalDate dateExpiration;
}