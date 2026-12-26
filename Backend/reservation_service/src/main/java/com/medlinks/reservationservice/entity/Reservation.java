package com.medlinks.reservationservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "reservation")
@Getter @Setter @NoArgsConstructor
public class Reservation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // identifie ce médicament dans les événements
    @Column(nullable = false, unique = true, length = 20)
    private String code;

    // code commun aux médicaments réservés ensemble : celui que le client présente
    // vide pour les réservations créées avant l'ajout du panier
    @Column(length = 20)
    private String panier;

    // identifiants des autres services, sans clé étrangère
    @Column(nullable = false) private Long userId;
    // copié à la réservation : le pharmacien n'a pas accès aux comptes ; vide si user_service n'a pas répondu
    private String nomClient;
    @Column(nullable = false) private Long pharmacieId;
    @Column(nullable = false) private Long medicamentId;

    private int quantite;

    // dans le service d'ordonnances ; vide si le médicament n'en demande pas, ou pour une ancienne réservation
    @Column(length = 64)
    private String ordonnanceId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(30)")
    private StatutReservation statut = StatutReservation.EN_ATTENTE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(30)")
    private EtatStock etatStock = EtatStock.AUCUN;

    private String motifRefus;

    @Column(nullable = false) private LocalDateTime dateCreation;
    // réponse attendue de la pharmacie : un repère, la demande n'expire pas
    @Column(nullable = false) private LocalDateTime dateExpiration;

    // remplies à la confirmation, puis à la remise au client
    private LocalDateTime dateLimiteRetrait;
    private LocalDateTime dateRetrait;

    // le client l'a supprimée de sa liste ; la pharmacie et l'ordonnance la gardent
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean masquee;

    // empêche par exemple une confirmation et une annulation simultanées
    @Version
    private Long version;

    public String codePanier() { return panier != null ? panier : code; }
}
