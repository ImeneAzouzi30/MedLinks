package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.exception.ConflictException;
import com.medlinks.reservationservice.exception.NotFoundException;
import com.medlinks.reservationservice.exception.ServiceIndisponibleException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.util.Map;

/** Appels vers le service approvisionnement, trouvé par son nom dans Eureka. */
@Component
public class OffreClient {
    private static final String SERVICE = "approvisionnement-service";

    private final LoadBalancerClient annuaire;
    private final RestClient http = RestClient.create();

    @Value("${CLE_INTERNE:}")
    private String cleInterne;

    public OffreClient(LoadBalancerClient annuaire) {
        this.annuaire = annuaire;
    }

    public record Offre(Long id, String fournisseurNom, String medicamentNom, BigDecimal prixUnitaire) {}

    public Offre reserver(Long offreId, int quantite, String jeton) {
        return appeler(offreId, "reserver", quantite, jeton);
    }

    public void liberer(Long offreId, int quantite, String jeton) {
        appeler(offreId, "liberer", quantite, jeton);
    }

    private Offre appeler(Long offreId, String action, int quantite, String jeton) {
        ServiceInstance instance = annuaire.choose(SERVICE);
        if (instance == null) throw indisponible();
        try {
            return http.post()
                    .uri(instance.getUri() + "/api/offres/stock/" + offreId + "/" + action)
                    .header("Authorization", "Bearer " + jeton)
                    .header("X-Cle-Interne", cleInterne)
                    .body(Map.of("quantite", quantite))
                    .retrieve()
                    .body(Offre.class);
        } catch (HttpClientErrorException.NotFound e) {
            throw new NotFoundException("Offre introuvable");
        } catch (HttpClientErrorException.Conflict e) {
            throw new ConflictException("Quantité non disponible : actualisez la liste des offres");
        } catch (RestClientException e) {
            throw indisponible();
        }
    }

    private ServiceIndisponibleException indisponible() {
        return new ServiceIndisponibleException("Le service des offres est indisponible, réessayez plus tard");
    }
}