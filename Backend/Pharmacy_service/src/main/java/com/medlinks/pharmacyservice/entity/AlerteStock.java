package com.medlinks.pharmacyservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

// demande d'un client : être prévenu quand une pharmacie a de nouveau ce médicament
// en attente tant que dateDisponible est vide ; ensuite, elle sert de notification
@Entity
@Table(name = "alerte_stock", indexes = @Index(columnList = "userId"))
@Getter @Setter @NoArgsConstructor
public class AlerteStock {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // identifiants des autres services, sans clé étrangère
    @Column(nullable = false) private Long userId;
    @Column(nullable = false) private Long medicamentId;
    @Column(nullable = false) private LocalDateTime dateCreation;

    private LocalDateTime dateDisponible;
    // nom au moment de l'annonce : le message reste lisible si la pharmacie change
    private String pharmacieNom;
    @Column(nullable = false) private boolean lue = false;
}
