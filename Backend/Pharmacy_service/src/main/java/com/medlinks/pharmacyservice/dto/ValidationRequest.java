package com.medlinks.pharmacyservice.dto;

import jakarta.validation.constraints.Size;

public record ValidationRequest(boolean valide, @Size(max = 255) String motifRejet) {}
