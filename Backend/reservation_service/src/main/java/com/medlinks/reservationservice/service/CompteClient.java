package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.exception.ServiceIndisponibleException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import java.time.Duration;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Relie un jeton Keycloak au numéro de compte MedLinks, que seul user_service connaît. */
@Component
@Slf4j
public class CompteClient {
    private static final String SERVICE = "user";

    private final LoadBalancerClient annuaire;
    private final RestClient http;
    // sujet du jeton, numéro de compte : ce lien ne change jamais
    private final Map<String, Long> comptes = new ConcurrentHashMap<>();

    public CompteClient(LoadBalancerClient annuaire) {
        this.annuaire = annuaire;
        SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
        delais.setConnectTimeout(Duration.ofSeconds(2));
        delais.setReadTimeout(Duration.ofSeconds(5));
        this.http = RestClient.builder().requestFactory(delais).build();
    }

    /** user_service n'ouvre un compte qu'à son titulaire (l'administrateur est traité avant). */
    public boolean estLeCompte(Jwt jeton, Long compteId) {
        Long connu = comptes.get(jeton.getSubject());
        if (connu != null) return connu.equals(compteId);
        ServiceInstance instance = annuaire.choose(SERVICE);
        if (instance == null) throw indisponible();
        try {
            http.get().uri(instance.getUri() + "/api/users/" + compteId)
                    .headers(h -> h.setBearerAuth(jeton.getTokenValue()))
                    .retrieve().toBodilessEntity();
        } catch (HttpClientErrorException.Forbidden | HttpClientErrorException.Unauthorized e) {
            return false;
        } catch (RestClientException e) {
            throw indisponible();
        }
        comptes.put(jeton.getSubject(), compteId);
        return true;
    }

    /** Prénom et nom du client qui réserve, lus avec son jeton ; null si le service ne répond pas : la réservation passe quand même. */
    public String nom(Long compteId) {
        if (!(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken j)) return null;
        try {
            ServiceInstance instance = annuaire.choose(SERVICE);
            if (instance == null) return null;
            Compte c = http.get().uri(instance.getUri() + "/api/users/" + compteId)
                    .headers(h -> h.setBearerAuth(j.getToken().getTokenValue()))
                    .retrieve().body(Compte.class);
            if (c == null) return null;
            String nom = Stream.of(c.prenom(), c.nom()).filter(Objects::nonNull).collect(Collectors.joining(" ")).trim();
            return nom.isEmpty() ? null : nom;
        } catch (RestClientException e) {
            log.warn("Nom du client {} non lu : {}", compteId, e.getMessage());
            return null;
        }
    }

    private record Compte(String prenom, String nom) {}

    private ServiceIndisponibleException indisponible() {
        return new ServiceIndisponibleException("Le service des utilisateurs est indisponible, réessayez plus tard");
    }
}
