package com.medlinks.pharmacyservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

public record ProprietaireRequest(@Schema(description = "Compte du pharmacien", example = "7") @NotNull Long proprietaireId) {}
