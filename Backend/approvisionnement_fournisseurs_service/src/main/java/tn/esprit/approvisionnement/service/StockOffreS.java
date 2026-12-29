package tn.esprit.approvisionnement.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.approvisionnement.entity.Offre;
import tn.esprit.approvisionnement.exception.ConflictException;
import tn.esprit.approvisionnement.exception.NotFoundException;
import tn.esprit.approvisionnement.repository.OffreRepository;

/** La disponibilité d'une offre suit les réservations. */
@Service
@RequiredArgsConstructor
public class StockOffreS {
    private final OffreRepository offres;

    @Transactional
    public void retirer(Long id, int quantite) {
        Offre o = offres.findById(id)
                .orElseThrow(() -> new NotFoundException("Offre introuvable : " + id));
        if (!o.estDisponible())
            throw new ConflictException("Cette offre n'est plus disponible");
        if (quantite > o.getQuantiteDisponible())
            throw new ConflictException("Il ne reste que " + o.getQuantiteDisponible() + " unité(s)");
        o.decrementer(quantite);
    }

    // une offre supprimée entre-temps : rien à rendre
    @Transactional
    public void rendre(Long id, int quantite) {
        offres.findById(id).ifPresent(o -> o.liberer(quantite));
    }
}
