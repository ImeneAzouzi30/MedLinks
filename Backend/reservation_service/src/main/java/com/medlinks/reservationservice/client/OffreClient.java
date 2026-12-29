package com.medlinks.reservationservice.client;

import com.medlinks.reservationservice.dto.OffreInfo;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

// name = nom du service dans Eureka : aucune adresse ni port en dur
@FeignClient(name = "approvisionnement-service")
public interface OffreClient {

    // chemin exact du contrôleur de l'approvisionnement, avec le jeton du client connecté
    @GetMapping("/api/offres/{id}")
    OffreInfo findById(@PathVariable("id") Long id, @RequestHeader("Authorization") String autorisation);
}