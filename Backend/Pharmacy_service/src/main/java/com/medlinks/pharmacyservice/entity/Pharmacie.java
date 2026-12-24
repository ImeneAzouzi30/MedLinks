package com.medlinks.pharmacyservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import java.time.DayOfWeek;
import java.time.LocalDateTime;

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

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TypePharmacie typePharmacie;

    // les heures d'ouverture, elles, viennent du type (application.properties)
    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "varchar(10)")
    private DayOfWeek jourRepos;

    // valeur saisie : la garde effective est calculée par GardeService
    @Column(nullable = false)
    private boolean gardeActive = false;
    private LocalDateTime gardeExpireLe;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutPharmacie statut = StatutPharmacie.EN_ATTENTE;

    private String motifRejet;

    // acceptée une première fois : une nouvelle vérification ne coupe pas le pharmacien de ses réservations
    @Column(nullable = false)
    @ColumnDefault("0")
    private boolean dejaValidee = false;

    // identifiant du pharmacien (vient du User_service)
    @Column(nullable = false, unique = true)
    private Long proprietaireId;

    // coordonnées du pharmacien, provisoires en attendant User_service
    // vides pour les pharmacies créées avant leur ajout
    private String pharmacienNom;
    private String pharmacienPrenom;
    private String pharmacienEmail;
    private String pharmacienTelephone;
    @Column(unique = true)
    private String numeroOrdre;

    private LocalDateTime dateDemande;
    private LocalDateTime dateDecision;

    // une pharmacie désactivée garde son stock et ses réservations, mais les clients ne la voient plus
    @Column(nullable = false)
    @ColumnDefault("1")
    private boolean actif = true;
}