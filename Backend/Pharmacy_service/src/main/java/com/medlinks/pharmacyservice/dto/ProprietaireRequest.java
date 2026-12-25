package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.NotNull;

public record ProprietaireRequest(@NotNull Long proprietaireId) {}
