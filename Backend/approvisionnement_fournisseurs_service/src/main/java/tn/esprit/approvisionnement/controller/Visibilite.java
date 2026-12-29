package tn.esprit.approvisionnement.controller;

import org.springframework.security.core.Authentication;
import tn.esprit.approvisionnement.dto.OffreDto;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

/** Qui voit quoi : l'admin tout, le pharmacien les laboratoires, le patient et le visiteur les solidaires. */
final class Visibilite {
    private Visibilite() {}

    static boolean peutVoir(OffreDto offre, Authentication auth) {
        if (aRole(auth, "ADMIN")) return true;
        boolean pharmacien = aRole(auth, "PHARMACIEN") || aRole(auth, "RESPONSABLE_PHARMACIE");
        return offre.getTypeFournisseur() == (pharmacien ? TypeFournisseur.LABORATOIRE : TypeFournisseur.SOLIDAIRE);
    }

    // auth est vide pour un visiteur
    static boolean aRole(Authentication auth, String role) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> ("ROLE_" + role).equals(a.getAuthority()));
    }
}