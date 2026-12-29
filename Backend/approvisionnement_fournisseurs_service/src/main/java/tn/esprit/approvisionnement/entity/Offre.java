package tn.esprit.approvisionnement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "offres")
@Getter @Setter
@NoArgsConstructor
public class Offre {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fournisseur_id")
    private Fournisseur fournisseur;

    @Column(nullable = false)
    private Long medicamentId;


    @Column(nullable = false) private Integer quantiteDisponible;
    @Column(nullable = false) private BigDecimal prixUnitaire;  // 0 pour un don
    @Column(nullable = false) private LocalDate dateExpiration;

    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private StatutOffre statut = StatutOffre.ACTIVE;

    @Version private Long version;

    public boolean estDisponible() {
        return fournisseur.estAgree() && statut == StatutOffre.ACTIVE && quantiteDisponible > 0
                && dateExpiration.isAfter(LocalDate.now());
    }

    public void decrementer(int q) {
        if (q > quantiteDisponible) throw new IllegalStateException("Quantité insuffisante");
        quantiteDisponible -= q;
        if (quantiteDisponible == 0) statut = StatutOffre.EPUISEE;
    }

    public void liberer(int q) {
        quantiteDisponible += q;
        if (statut == StatutOffre.EPUISEE) statut = StatutOffre.ACTIVE;
    }
}
