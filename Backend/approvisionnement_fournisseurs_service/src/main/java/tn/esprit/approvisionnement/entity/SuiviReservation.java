package tn.esprit.approvisionnement.entity;

import jakarta.persistence.*;
import lombok.*;

/** Ce qui a déjà été fait pour une réservation : un message rejoué ne décrémente pas deux fois. */
@Entity
@Table(name = "suivi_reservations")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class SuiviReservation {
    public enum Etat { APPLIQUEE, LIBEREE, REFUSEE }

    @Id
    private String reference;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Etat etat;
}