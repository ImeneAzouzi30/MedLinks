package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.exception.NotFoundException;
import com.medlinks.reservationservice.exception.ServiceIndisponibleException;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Relie un jeton Keycloak au numéro de compte MedLinks, que seul user_service connaît. */
@Component
@RequiredArgsConstructor
@Slf4j
public class CompteClient {
    private final UserFeign users;
    // sujet du jeton, numéro de compte : ce lien ne change jamais
    private final Map<String, Long> comptes = new ConcurrentHashMap<>();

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

    /** Prénom et nom du client qui réserve, lus avec son jeton ; null si le service ne répond pas : la réservation passe quand même. */
    public String nom(Long compteId) {
        if (!(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken j)) return null;
        try {
            UserFeign.Compte c = users.compte(porteur(j.getToken()), compteId);
            if (c == null) return null;
            String nom = Stream.of(c.prenom(), c.nom()).filter(Objects::nonNull).collect(Collectors.joining(" ")).trim();
            return nom.isEmpty() ? null : nom;
        } catch (FeignException e) {
            log.warn("Nom du client {} non lu : {}", compteId, e.getMessage());
            return null;
        }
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
