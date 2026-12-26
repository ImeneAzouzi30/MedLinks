package com.medlinks.reservationservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

// message conservé pour un client ou une pharmacie, même après la fin de la réservation
@Entity
@Table(name = "notification", indexes = @Index(columnList = "destinataire, destinataireId"))
@Getter @Setter @NoArgsConstructor
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // varchar : une nouvelle valeur s'ajoute sans modifier la table
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(30)")
    private Destinataire destinataire;

    // userId pour un client, pharmacieId pour une pharmacie
    @Column(nullable = false) private Long destinataireId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(30)")
    private TypeNotification type;

    @Column(nullable = false, length = 20) private String codeReservation;
    @Column(nullable = false) private Long medicamentId;
    private int quantite;
    // médicaments concernés dans le panier ; medicamentId est le premier
    private Integer nombre;
    private String motif;

    @Column(nullable = false) private LocalDateTime date;
    @Column(nullable = false) private boolean lue = false;
}
