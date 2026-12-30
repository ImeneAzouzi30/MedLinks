package com.medlinks.pharmacyservice.service;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import java.util.List;

/** Appels vers user_service, trouvé dans Eureka par son nom « user ». */
@FeignClient(name = "user")
public interface UserFeign {
    record Compte(Long id, String role) {}

    @GetMapping("/api/users")
    List<Compte> comptes(@RequestHeader(HttpHeaders.AUTHORIZATION) String jeton);

    @GetMapping("/api/users/me")
    Compte moi(@RequestHeader(HttpHeaders.AUTHORIZATION) String jeton);

    @GetMapping("/api/users/{id}")
    Compte compte(@RequestHeader(HttpHeaders.AUTHORIZATION) String jeton, @PathVariable("id") Long id);
}
