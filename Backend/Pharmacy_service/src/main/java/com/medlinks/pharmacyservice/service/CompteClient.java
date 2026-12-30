package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.exception.NotFoundException;
import com.medlinks.pharmacyservice.exception.ServiceIndisponibleException;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Relie un jeton Keycloak au numéro de compte MedLinks, que seul user_service connaît. */
@Component
@RequiredArgsConstructor
public class CompteClient {
    private final UserFeign users;
    // sujet du jeton, numéro de compte : ce lien ne change jamais
    private final Map<String, Long> comptes = new ConcurrentHashMap<>();

    /** Une pharmacie appartient à un compte pharmacien qui existe. Le jeton est celui de l'administrateur. */
    public void verifierPharmacien(Jwt jeton, Long compteId) {
        List<UserFeign.Compte> liste;
        try {
            liste = users.comptes(porteur(jeton));
        } catch (FeignException e) {
            throw indisponible();
        }
        if (liste == null || liste.stream().noneMatch(c -> compteId.equals(c.id()) && "PHARMACIEN".equals(c.role())))
            throw new IllegalArgumentException("Aucun compte pharmacien ne porte le n° " + compteId);
    }

    /** user_service n'ouvre un compte qu'à son titulaire (l'administrateur est traité avant). */
    public boolean estLeCompte(Jwt jeton, Long compteId) {
        Long connu = comptes.get(jeton.getSubject());
        if (connu != null) return connu.equals(compteId);
        try {
            users.compte(porteur(jeton), compteId);
        } catch (FeignException.Forbidden | FeignException.Unauthorized e) {
            return false;
        } catch (FeignException e) {
            throw indisponible();
        }
        comptes.put(jeton.getSubject(), compteId);
        return true;
    }

    /** Numéro du compte connecté : la personne n'a pas à le saisir. */
    public Long moi(Jwt jeton) {
        Long connu = comptes.get(jeton.getSubject());
        if (connu != null) return connu;
        Long id;
        try {
            id = users.moi(porteur(jeton)).id();
        } catch (FeignException.NotFound e) {
            throw new NotFoundException("Aucun compte MedLinks pour cet utilisateur");
        } catch (FeignException e) {
            throw indisponible();
        }
        comptes.put(jeton.getSubject(), id);
        return id;
    }

    private String porteur(Jwt jeton) { return "Bearer " + jeton.getTokenValue(); }

    private ServiceIndisponibleException indisponible() {
        return new ServiceIndisponibleException("Le service des utilisateurs est indisponible, réessayez plus tard");
    }
}
