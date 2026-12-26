package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.exception.*;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import java.time.Duration;

/** Le médicament demande-t-il une ordonnance (Medicine_service), et celle du client existe-t-elle (prescription-service) ? */
@Component
public class OrdonnanceClient {
    private final LoadBalancerClient annuaire;
    private final RestClient http;

    public OrdonnanceClient(LoadBalancerClient annuaire) {
        this.annuaire = annuaire;
        SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
        delais.setConnectTimeout(Duration.ofSeconds(2));
        delais.setReadTimeout(Duration.ofSeconds(8));
        this.http = RestClient.builder().requestFactory(delais).build();
    }

    private record Medicament(Boolean prescriptionRequired) {}

    public boolean requise(Long medicamentId) {
        String panne = "Le service des médicaments est indisponible, réessayez plus tard";
        try {
            Medicament m = http.get().uri(adresse("medicine-service", panne) + "/api/medicines/{id}", medicamentId)
                    .retrieve().body(Medicament.class);
            // sans réponse claire, on ne laisse pas passer
            if (m == null || m.prescriptionRequired() == null) throw new ServiceIndisponibleException(panne);
            return m.prescriptionRequired();
        } catch (HttpClientErrorException.NotFound e) {
            throw new NotFoundException("Médicament introuvable : " + medicamentId);
        } catch (RestClientException e) {
            throw new ServiceIndisponibleException(panne);
        }
    }

    /** Le service d'ordonnances n'ouvre une ordonnance de patient qu'à son titulaire. */
    public void verifier(String ordonnanceId, Long userId) {
        String panne = "Le service des ordonnances est indisponible, réessayez plus tard";
        String base = adresse("prescription-service", panne);
        try {
            http.get().uri(base + "/api/prescriptions/{id}", ordonnanceId)
                    .headers(h -> {
                        if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken j)
                            h.setBearerAuth(j.getToken().getTokenValue());
                        h.set("X-User-Id", String.valueOf(userId));
                        h.set("X-User-Role", "PATIENT");
                    })
                    .retrieve().toBodilessEntity();
        } catch (HttpClientErrorException.NotFound | HttpClientErrorException.Forbidden e) {
            // même réponse dans les deux cas : on ne dit pas qu'elle existe chez un autre client
            throw new NotFoundException("Ordonnance introuvable : joignez l'une des vôtres");
        } catch (RestClientException e) {
            throw new ServiceIndisponibleException(panne);
        }
    }

    private String adresse(String service, String panne) {
        ServiceInstance instance = annuaire.choose(service);
        if (instance == null) throw new ServiceIndisponibleException(panne);
        return instance.getUri().toString();
    }
}
