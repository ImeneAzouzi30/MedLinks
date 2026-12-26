package com.medlinks.pharmacyservice.dto;

import java.time.LocalDateTime;

public record AlerteStockResponse(
        Long id, Long medicamentId, LocalDateTime dateCreation,
        LocalDateTime dateDisponible, String pharmacieNom, boolean lue) {}
