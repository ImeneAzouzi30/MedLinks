package tn.esprit.approvisionnement.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "fournisseurs")
@Getter
@Setter @NoArgsConstructor
public class Fournisseur {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "keycloak_id", unique = true)
    private String userId;          // id Keycloak de l'utilisateur connecté
    @Column(nullable = false)
    private String nom;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TypeFournisseur type;
    private String telephone;
    private String gouvernorat;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutValidation statut = StatutValidation.EN_ATTENTE;
    private String motifRefus;

    public void valider() { statut = StatutValidation.VALIDE; motifRefus = null; }
    public void refuser() {
        statut = StatutValidation.REFUS;
        motifRefus = "Dossier refusé par l'administrateur";
    }
    public boolean estAgree() { return statut == StatutValidation.VALIDE; }
}