package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.dto.OffreEvent;
import tn.esprit.approvisionnement.dto.ReservationOffreEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.approvisionnement.entity.*;
import tn.esprit.approvisionnement.entity.SuiviReservation.Etat;
import tn.esprit.approvisionnement.repository.OffreRepository;
import tn.esprit.approvisionnement.repository.SuiviReservationRepository;

/** La quantité d'une offre suit les réservations reçues par RabbitMQ. */
@Service
@RequiredArgsConstructor
@Transactional
public class StockOffreS {
    private final OffreRepository offres;
    private final SuiviReservationRepository suivis;
    private final NotificationOffreS notifications;

    public record Resultat(boolean refusee, OffreEvent epuisee) {}

    public Resultat confirmer(ReservationOffreEvent e) {
        SuiviReservation deja = suivis.findById(e.reference()).orElse(null);
        if (deja != null) return new Resultat(deja.getEtat() == Etat.REFUSEE, null);

        Offre o = offres.findById(e.offreId()).orElse(null);
        if (o == null || !o.estDisponible() || e.quantite() > o.getQuantiteDisponible()) {
            suivis.save(new SuiviReservation(e.reference(), Etat.REFUSEE));
            notifications.reservationRefusee(e);
            return new Resultat(true, null);
        }

        o.decrementer(e.quantite());
        suivis.save(new SuiviReservation(e.reference(), Etat.APPLIQUEE));
        Fournisseur f = o.getFournisseur();
        notifications.reservationAppliquee(e, f.getUserId(), f.getNom(), o.getQuantiteDisponible());

        OffreEvent epuisee = o.getStatut() != StatutOffre.EPUISEE ? null : new OffreEvent(
                "EPUISEE-" + e.reference(), "OffreEpuisee", o.getId(), e.medicamentNom(),
                f.getUserId(), f.getNom(), f.getType().name());
        return new Resultat(false, epuisee);
    }

    public void liberer(ReservationOffreEvent e) {
        SuiviReservation suivi = suivis.findById(e.reference()).orElse(null);
        // annulation reçue avant la confirmation : la confirmation sera ignorée
        if (suivi == null) {
            suivis.save(new SuiviReservation(e.reference(), Etat.LIBEREE));
            return;
        }
        if (suivi.getEtat() != Etat.APPLIQUEE) return;

        suivi.setEtat(Etat.LIBEREE);
        offres.findById(e.offreId()).ifPresent(o -> {
            o.liberer(e.quantite());
            notifications.reservationAnnulee(e, o.getFournisseur().getUserId());
        });
    }
}