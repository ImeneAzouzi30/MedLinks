package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.Min;

public record StockUpdateRequest(@Min(0) Integer quantite, @Min(0) Integer seuilCritique) {}


