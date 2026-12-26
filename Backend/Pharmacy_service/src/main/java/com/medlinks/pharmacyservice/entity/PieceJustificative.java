package com.medlinks.pharmacyservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

// le fichier est sur le disque (pieces.dossier), pas en base
@Entity
@Table(name = "piece_justificative",
        uniqueConstraints = @UniqueConstraint(columnNames = {"pharmacieId", "type"}))
@Getter @Setter @NoArgsConstructor
public class PieceJustificative {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long pharmacieId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(30)")
    private TypePiece type;

    // nom d'origine, affiché seulement : le fichier est enregistré sous un nom aléatoire
    @Column(nullable = false) private String nom;
    @Column(nullable = false) private String fichier;
    @Column(nullable = false) private String format;
    private long taille;
    @Column(nullable = false) private LocalDateTime dateDepot;
}
