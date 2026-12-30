package com.medlinks.reservationservice.service;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

/** Appels vers user_service, trouvé dans Eureka par son nom « user ». */
@FeignClient(name = "user")
public interface UserFeign {
    record Compte(String prenom, String nom) {}
    record Moi(Long id) {}

    @GetMapping("/api/users/me")
    Moi moi(@RequestHeader(HttpHeaders.AUTHORIZATION) String jeton);

    @GetMapping("/api/users/{id}")
    Compte compte(@RequestHeader(HttpHeaders.AUTHORIZATION) String jeton, @PathVariable("id") Long id);
}
