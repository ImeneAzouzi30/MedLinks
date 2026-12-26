package com.medlinks.pharmacyservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

// message adressé au pharmacien, conservé jusqu'à la suppression de sa pharmacie
@Entity
@Table(name = "notification", indexes = @Index(columnList = "pharmacieId"))
@Getter @Setter @NoArgsConstructor
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long pharmacieId;

    // varchar : un nouveau type s'ajoute sans modifier la table
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(30)")
    private TypeNotification type;

    @Column(nullable = false)
    private String message;

    @Column(nullable = false)
    private LocalDateTime date;

    @Column(nullable = false)
    private boolean lue = false;
}
