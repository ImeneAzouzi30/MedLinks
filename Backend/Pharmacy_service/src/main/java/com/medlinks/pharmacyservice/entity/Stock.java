package com.medlinks.pharmacyservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "stock",
        uniqueConstraints = @UniqueConstraint(columnNames = {"pharmacie_id", "medicament_id"}))
@Getter @Setter @NoArgsConstructor
public class Stock {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pharmacie_id")
    private Pharmacie pharmacie;

    // identifiant du médicament (Medicine_service)
    @Column(name = "medicament_id", nullable = false)
    private Long medicamentId;

    private int quantite;
    private int seuilCritique;
    private LocalDateTime dateMiseAJour;

    @PrePersist @PreUpdate
    void majDate() { dateMiseAJour = LocalDateTime.now(); }
}