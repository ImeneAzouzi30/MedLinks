package com.medlinks.reservationservice.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record MasquageRequest(@NotEmpty @Size(max = 1000) List<@NotNull Long> ids) {}
