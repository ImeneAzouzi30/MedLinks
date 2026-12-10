package com.medlinks.pharmacyservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "pharmacie")
@Getter @Setter @NoArgsConstructor
public class Pharmacie {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) private String nom;
    @Column(nullable = false) private String adresse;
    @Column(nullable = false) private String ville;
    private String telephone;
    private Double latitude;
    private Double longitude;
    private boolean deGarde;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutPharmacie statut = StatutPharmacie.EN_ATTENTE;

    private String motifRejet;

    // identifiant du pharmacien (vient du User_service)
    @Column(nullable = false, unique = true)
    private Long proprietaireId;
}