package com.medlinks.pharmacyservice.dto;

// boîtes mises de côté pour des clients qui ne les ont pas encore retirées
public record StockReserve(Long medicamentId, long quantite) {}
