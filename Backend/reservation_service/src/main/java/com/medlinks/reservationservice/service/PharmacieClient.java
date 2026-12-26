package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.exception.*;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;
import java.time.Duration;
import java.time.LocalDateTime;

// appels REST vers Pharmacy_service, trouvé par son nom dans Eureka
@Component
public class PharmacieClient {
    private static final String SERVICE = "pharmacy-service";

    private final LoadBalancerClient annuaire;
    private final RestClient http;

    public PharmacieClient(LoadBalancerClient annuaire) {
        this.annuaire = annuaire;
        SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
        delais.setConnectTimeout(Duration.ofSeconds(2));
        delais.setReadTimeout(Duration.ofSeconds(5));
        this.http = RestClient.builder().requestFactory(delais).build();
    }

    public record Pharmacie(Long id, String statut, Boolean actif) {}
    public record Proprietaire(Long proprietaireId) {}
    public record Echeance(LocalDateTime date) {}
    public record Stock(Long medicamentId, int quantite) {}

    public Pharmacie pharmacie(Long id) {
        return get("/api/pharmacies/" + id, Pharmacie.class, "Pharmacie introuvable : " + id);
    }

    // compte du pharmacien, dans user_service
    public Long proprietaire(Long id) {
        return get("/api/pharmacies/" + id, Proprietaire.class, "Pharmacie introuvable : " + id).proprietaireId();
    }

    // fin du délai en ne comptant que les heures d'ouverture de la pharmacie
    public LocalDateTime echeance(Long id, Duration duree) {
        return get("/api/pharmacies/" + id + "/echeance?duree=" + duree, Echeance.class, "Pharmacie introuvable : " + id).date();
    }

    public Stock stock(Long pharmacieId, Long medicamentId) {
        return get("/api/pharmacies/" + pharmacieId + "/stocks/" + medicamentId, Stock.class,
                "Cette pharmacie n'a pas le médicament : " + medicamentId);
    }

    private <T> T get(String chemin, Class<T> type, String absent) {
        ServiceInstance instance = annuaire.choose(SERVICE);
        if (instance == null) throw indisponible();
        try {
            return http.get().uri(instance.getUri() + chemin).retrieve().body(type);
        } catch (HttpClientErrorException.NotFound e) {
            throw new NotFoundException(absent);
        } catch (RestClientException e) {
            throw indisponible();
        }
    }

    private ServiceIndisponibleException indisponible() {
        return new ServiceIndisponibleException("Le service des pharmacies est indisponible, réessayez plus tard");
    }
}
