package tn.esprit.approvisionnement.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.esprit.approvisionnement.dto.OffreDto;
import tn.esprit.approvisionnement.exception.ForbiddenException;
import tn.esprit.approvisionnement.exception.NotFoundException;
import tn.esprit.approvisionnement.service.IOffre;
import tn.esprit.approvisionnement.service.StockOffreS;

/** Réservé au service réservation : il envoie la clé interne avec le jeton du client. */
@RestController
@RequestMapping("/api/offres/stock")
@RequiredArgsConstructor
public class OffreStockController {
    private final IOffre offres;
    private final StockOffreS stock;

    @Value("${CLE_INTERNE:}")
    private String cleInterne;

    public record Quantite(@Min(1) int quantite) {}

    @PostMapping("/{id}/reserver")
    public OffreDto reserver(@PathVariable Long id, @Valid @RequestBody Quantite q,
                             @RequestHeader("X-Cle-Interne") String cle, Authentication auth) {
        verifier(cle);
        OffreDto offre = offres.getoffrebyid(id, false);
        if (!Visibilite.peutVoir(offre, auth))
            throw new NotFoundException("Offre introuvable : " + id);
        stock.retirer(id, q.quantite());
        return offre;
    }

    @PostMapping("/{id}/liberer")
    public void liberer(@PathVariable Long id, @Valid @RequestBody Quantite q,
                        @RequestHeader("X-Cle-Interne") String cle) {
        verifier(cle);
        stock.rendre(id, q.quantite());
    }

    private void verifier(String cle) {
        if (cleInterne.isBlank() || !cleInterne.equals(cle))
            throw new ForbiddenException("Action réservée au service réservation");
    }
}