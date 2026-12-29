package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.dto.OffreEvent;
import tn.esprit.approvisionnement.dto.ReservationOffreEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.approvisionnement.entity.NotificationOffre;
import tn.esprit.approvisionnement.exception.NotFoundException;
import tn.esprit.approvisionnement.repository.NotificationOffreRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationOffreS {
    private final NotificationOffreRepository repo;

    public record Vue(Long id, String type, String titre, String texte, LocalDateTime date, boolean lue) {}

    // ---------- création à partir des événements ----------

    public void offre(OffreEvent e) {
        if ("OffreEpuisee".equals(e.type()))
            creer(e.eventId(), e.fournisseurCompte(), null, "OFFRE_EPUISEE", "Offre épuisée",
                    "Votre offre de " + e.medicamentNom() + " a atteint 0 unité.");
        else
            creer(e.eventId(), null, e.typeFournisseur(), "NOUVELLE_OFFRE", "Nouvelle offre disponible",
                    e.fournisseurNom() + " propose " + e.medicamentNom() + ".");
    }

    public void reservationAppliquee(ReservationOffreEvent e, String compteFournisseur, String fournisseur, int reste) {
        creer("RESERVEE-" + e.reference(), compteFournisseur, null, "OFFRE_RESERVEE", "Votre offre a été réservée",
                e.quantite() + " × " + e.medicamentNom() + ", il reste " + reste + " unité(s).");
        creer("CONFIRMEE-" + e.reference(), e.compte(), null, "CONFIRMEE", "Réservation d’offre confirmée",
                e.quantite() + " × " + e.medicamentNom() + ", " + fournisseur + ".");
    }

    public void reservationRefusee(ReservationOffreEvent e) {
        creer("REFUSEE-" + e.reference(), e.compte(), null, "REFUSEE", "Réservation d’offre refusée",
                "La quantité demandée de " + e.medicamentNom() + " n’est plus disponible.");
    }

    public void reservationAnnulee(ReservationOffreEvent e, String compteFournisseur) {
        creer("ANNULEE-" + e.reference(), compteFournisseur, null, "RESERVATION_ANNULEE", "Réservation annulée",
                e.quantite() + " × " + e.medicamentNom() + " reviennent dans votre offre.");
    }

    private void creer(String cle, String destinataire, String audience, String type, String titre, String texte) {
        if (repo.existsByCle(cle)) return;
        NotificationOffre n = new NotificationOffre();
        n.setCle(cle);
        n.setDestinataire(destinataire);
        n.setAudience(audience);
        n.setType(type);
        n.setTitre(titre);
        n.setTexte(texte);
        n.setDate(LocalDateTime.now());
        repo.save(n);
    }

    // ---------- lecture ----------

    public List<Vue> miennes(String compte, String audience) {
        return repo.findTop100ByDestinataireOrAudienceOrderByIdDesc(compte, audience).stream()
                .map(n -> new Vue(n.getId(), n.getType(), n.getTitre(), n.getTexte(), n.getDate(),
                        n.getLecteurs().contains(compte)))
                .toList();
    }

    public void lire(Long id, String compte, String audience) {
        NotificationOffre n = repo.findById(id)
                .filter(x -> compte.equals(x.getDestinataire()) || audience.equals(x.getAudience()))
                .orElseThrow(() -> new NotFoundException("Notification introuvable : " + id));
        n.getLecteurs().add(compte);
    }
}