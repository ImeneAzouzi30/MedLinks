package com.medlinks.pharmacyservice.service;

import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import java.net.URI;
import java.time.Duration;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Relie un jeton Keycloak au numéro de compte MedLinks, que seul user_service connaît. */
@Component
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

    /** Une pharmacie appartient à un compte pharmacien qui existe. Le jeton est celui de l'administrateur. */
    public void verifierPharmacien(Jwt jeton, Long compteId) {
        Compte[] liste = http.get().uri(adresse() + "/api/users")
                .headers(h -> h.setBearerAuth(jeton.getTokenValue()))
                .retrieve().body(Compte[].class);
        if (liste == null || Arrays.stream(liste).noneMatch(c -> compteId.equals(c.id()) && "PHARMACIEN".equals(c.role())))
            throw new IllegalArgumentException("Aucun compte pharmacien ne porte le n° " + compteId);
    }

    private record Compte(Long id, String role) {}

    private URI adresse() {
        ServiceInstance instance = annuaire.choose(SERVICE);
        if (instance == null) throw new IllegalStateException("Le service des utilisateurs est indisponible");
        return instance.getUri();
    }

    /** user_service n'ouvre un compte qu'à son titulaire (l'administrateur est traité avant). */
    public boolean estLeCompte(Jwt jeton, Long compteId) {
        Long connu = comptes.get(jeton.getSubject());
        if (connu != null) return connu.equals(compteId);
        URI adresse = adresse();
        try {
            http.get().uri(adresse + "/api/users/" + compteId)
                    .headers(h -> h.setBearerAuth(jeton.getTokenValue()))
                    .retrieve().toBodilessEntity();
        } catch (HttpClientErrorException.Forbidden | HttpClientErrorException.Unauthorized e) {
            return false;
        }
        comptes.put(jeton.getSubject(), compteId);
        return true;
    }
}
