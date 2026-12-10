package com.medlinks.pharmacyservice.dto;

import java.time.LocalDateTime;

public record StockResponse(
        Long id, Long pharmacieId, Long medicamentId, int quantite, int seuilCritique,
        boolean enAlerte, LocalDateTime dateMiseAJour) {}