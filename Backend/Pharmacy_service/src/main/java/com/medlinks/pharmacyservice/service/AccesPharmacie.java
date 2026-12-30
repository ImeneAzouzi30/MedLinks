package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.repository.AlerteStockRepository;
import com.medlinks.pharmacyservice.repository.PharmacieRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/** Un pharmacien n'agit que sur sa pharmacie ; l'administrateur agit sur toutes. */
@Component
@RequiredArgsConstructor
public class AccesPharmacie {
    private final PharmacieRepository repo;
    private final AlerteStockRepository alertes;
    private final CompteClient comptes;

    public boolean peutCreerPour(Authentication qui, Long proprietaireId) {
        if (a(qui, "ROLE_ADMIN")) return true;
        return a(qui, "ROLE_PHARMACIEN") && estLeCompte(qui, proprietaireId);
    }

    /** Numéro du compte connecté, lu avec son jeton. */
    public Long moi(Authentication qui) {
        if (qui instanceof JwtAuthenticationToken j) return comptes.moi(j.getToken());
        throw new AccessDeniedException("Connectez-vous pour continuer");
    }

    /** Un pharmacien crée sa propre pharmacie ; l'administrateur désigne un pharmacien. */
    public Long proprietaire(Authentication qui, Long choisi) {
        if (!a(qui, "ROLE_ADMIN")) return moi(qui);
        if (choisi == null) throw new IllegalArgumentException("Indiquez le compte du pharmacien");
        verifierProprietaire(qui, choisi);
        return choisi;
    }

    /** L'administrateur désigne le propriétaire : ce compte doit exister et être celui d'un pharmacien. */
    public void verifierProprietaire(Authentication qui, Long proprietaireId) {
        if (a(qui, "ROLE_ADMIN") && qui instanceof JwtAuthenticationToken j)
            comptes.verifierPharmacien(j.getToken(), proprietaireId);
    }

    public boolean estLeCompte(Authentication qui, Long compteId) {
        return qui instanceof JwtAuthenticationToken j && comptes.estLeCompte(j.getToken(), compteId);
    }

    /** Une alerte absente n'est pas refusée ici : le service répond « introuvable ». */
    public boolean peutGererAlerte(Authentication qui, Long id) {
        return alertes.findById(id).map(a -> estLeCompte(qui, a.getUserId())).orElse(true);
    }

    public boolean peutGerer(Authentication qui, Long pharmacieId) {
        if (a(qui, "ROLE_ADMIN")) return true;
        return repo.findById(pharmacieId).map(p -> peutCreerPour(qui, p.getProprietaireId())).orElse(false);
    }

    private boolean a(Authentication qui, String role) {
        return qui != null && qui.getAuthorities().stream().anyMatch(r -> role.equals(r.getAuthority()));
    }
}
