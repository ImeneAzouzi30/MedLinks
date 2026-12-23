package com.medlinks.pharmacyservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// une ligne par réservation : un message reçu deux fois ne modifie le stock qu'une fois
@Entity
@Table(name = "blocage_stock")
@Getter @Setter @NoArgsConstructor
public class BlocageStock {
    // code de la réservation (Reservation_service)
    @Id @Column(length = 20)
    private String codeReservation;

    @Column(nullable = false) private Long pharmacieId;
    @Column(nullable = false) private Long medicamentId;
    private int quantite;

    // varchar : une nouvelle valeur s'ajoute sans modifier la table
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(30)")
    private StatutBlocage statut;
}
