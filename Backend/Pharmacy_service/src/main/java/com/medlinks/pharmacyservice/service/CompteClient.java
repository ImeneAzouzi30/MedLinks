package com.medlinks.pharmacyservice.service;

import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import java.time.Duration;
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

    /** user_service n'ouvre un compte qu'à son titulaire (l'administrateur est traité avant). */
    public boolean estLeCompte(Jwt jeton, Long compteId) {
        Long connu = comptes.get(jeton.getSubject());
        if (connu != null) return connu.equals(compteId);
        ServiceInstance instance = annuaire.choose(SERVICE);
        if (instance == null) throw new IllegalStateException("Le service des utilisateurs est indisponible");
        try {
            http.get().uri(instance.getUri() + "/api/users/" + compteId)
                    .headers(h -> h.setBearerAuth(jeton.getTokenValue()))
                    .retrieve().toBodilessEntity();
        } catch (HttpClientErrorException.Forbidden | HttpClientErrorException.Unauthorized e) {
            return false;
        }
        comptes.put(jeton.getSubject(), compteId);
        return true;
    }
}
