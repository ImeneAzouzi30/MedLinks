package tn.esprit.approvisionnement.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.esprit.approvisionnement.service.NotificationOffreS;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications")
public class NotificationOffreController {
    private final NotificationOffreS service;

    @GetMapping
    public List<NotificationOffreS.Vue> miennes(Authentication auth) {
        return service.miennes(auth.getName(), audience(auth));
    }

    @PatchMapping("/{id}/lue")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void lire(@PathVariable Long id, Authentication auth) {
        service.lire(id, auth.getName(), audience(auth));
    }

    // les nouvelles offres : laboratoires pour le pharmacien, solidaires pour le patient
    private String audience(Authentication auth) {
        if (Visibilite.aRole(auth, "PHARMACIEN") || Visibilite.aRole(auth, "RESPONSABLE_PHARMACIE"))
            return "LABORATOIRE";
        return Visibilite.aRole(auth, "PATIENT") ? "SOLIDAIRE" : "AUCUNE";
    }
}