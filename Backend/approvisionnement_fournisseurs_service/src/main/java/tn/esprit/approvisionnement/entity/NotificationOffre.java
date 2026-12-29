package tn.esprit.approvisionnement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

/** Destinée à un compte (destinataire) ou à tous les clients d'un type de fournisseur (audience). */
@Entity
@Table(name = "notifications_offres")
@Getter @Setter @NoArgsConstructor
public class NotificationOffre {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // une seule notification par événement
    @Column(nullable = false, unique = true)
    private String cle;

    private String destinataire;
    private String audience;

    @Column(nullable = false) private String type;
    @Column(nullable = false) private String titre;
    @Column(nullable = false, length = 500) private String texte;
    @Column(nullable = false) private LocalDateTime date;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "notifications_offres_lecteurs", joinColumns = @JoinColumn(name = "notification_id"))
    @Column(name = "compte")
    private Set<String> lecteurs = new HashSet<>();
}