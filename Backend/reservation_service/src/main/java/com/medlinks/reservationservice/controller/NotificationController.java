package com.medlinks.reservationservice.controller;

import com.medlinks.reservationservice.dto.NotificationResponse;
import com.medlinks.reservationservice.service.AccesReservation;
import com.medlinks.reservationservice.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reservations/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Suivi des réservations pour le client et la pharmacie")
public class NotificationController {
    private final NotificationService service;
    private final AccesReservation acces;

    @GetMapping
    @Operation(summary = "Mes notifications, ou celles d'une pharmacie, la plus récente en premier",
            description = "Sans userId ni pharmacieId : celles de la personne connectée.")
    @ApiResponse(responseCode = "200", description = "Liste, vide si aucune notification")
    @ApiResponse(responseCode = "400", description = "userId et pharmacieId ne vont pas ensemble", content = @Content)
    public List<NotificationResponse> lister(@RequestParam(required = false) Long userId,
                                             @RequestParam(required = false) Long pharmacieId) {
        if (userId == null && pharmacieId == null) userId = acces.moi();
        acces.recherche(userId, pharmacieId, null);
        return service.lister(userId, pharmacieId);
    }

    @PatchMapping("/{id}/lue")
    @Operation(summary = "Marquer une notification comme lue")
    @ApiResponse(responseCode = "200", description = "Notification lue")
    @ApiResponse(responseCode = "404", description = "Notification introuvable", content = @Content)
    public NotificationResponse lire(@PathVariable Long id) {
        acces.notification(id);
        return service.lire(id);
    }
}
