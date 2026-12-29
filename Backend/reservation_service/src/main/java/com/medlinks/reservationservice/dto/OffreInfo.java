package com.medlinks.reservationservice.dto;

import java.math.BigDecimal;

/** DTO distant : reprend les clés du JSON renvoyé par l'approvisionnement. */
public record OffreInfo(Long id, String fournisseurNom, String medicamentNom, BigDecimal prixUnitaire,
                        int quantiteDisponible) {}