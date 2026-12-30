package com.medlinks.reservationservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Réservation d'une offre de fournisseur : sans pharmacie, contrairement à Reservation. */
@Entity
@Table(name = "reservation_offre")
@Getter @Setter @NoArgsConstructor
public class ReservationOffre {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // identifiant Keycloak du client
    @Column(nullable = false) private String compte;
    // prénom et nom lus dans son jeton ; absent des anciennes réservations
    @JsonIgnore private String nomClient;
    @Column(nullable = false) private Long offreId;
    private String medicamentNom;
    private String fournisseurNom;
    private BigDecimal prixUnitaire;
    private int quantite;

    @Column(nullable = false) private boolean annulee;
    // réponse de l'approvisionnement : stock insuffisant
    @Column(nullable = false) private boolean refusee;
    // identifiant envoyé dans les messages RabbitMQ
    @JsonIgnore private String reference;
    // message RabbitMQ pas encore parti
    @Column(nullable = false) @JsonIgnore private boolean envoiEnAttente;
    @Column(nullable = false) private LocalDateTime dateCreation;

    // empêche deux annulations en même temps
    @Version private Long version;
}