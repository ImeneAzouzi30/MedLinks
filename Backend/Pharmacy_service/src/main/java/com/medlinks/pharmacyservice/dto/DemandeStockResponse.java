package com.medlinks.pharmacyservice.dto;

// nombre de clients qui attendent le retour d'un médicament, sans dire lesquels
public record DemandeStockResponse(Long medicamentId, long clients) {}
