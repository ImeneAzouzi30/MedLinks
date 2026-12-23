package com.medlinks.pharmacyservice.controller;

import com.medlinks.pharmacyservice.dto.NotificationResponse;
import com.medlinks.pharmacyservice.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/pharmacies/{pharmacieId}/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Décisions de l'administrateur annoncées au pharmacien")
public class NotificationController {
    private final NotificationService service;

    @GetMapping
    @Operation(summary = "Notifications d'une pharmacie, la plus récente en premier")
    public List<NotificationResponse> lister(@PathVariable Long pharmacieId) { return service.lister(pharmacieId); }

    @PatchMapping("/{id}/lue")
    @Operation(summary = "Marquer une notification comme lue")
    public NotificationResponse lire(@PathVariable Long pharmacieId, @PathVariable Long id) {
        return service.lire(pharmacieId, id);
    }
}
