package com.medlinks.pharmacyservice.controller;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.service.AccesPharmacie;
import com.medlinks.pharmacyservice.service.AlerteStockService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/pharmacies/alertes")
@RequiredArgsConstructor
@Tag(name = "Alertes de stock", description = "Prévenir un client du retour d'un médicament, toutes pharmacies confondues")
public class AlerteStockController {
    private final AlerteStockService service;
    private final AccesPharmacie acces;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Demander à être prévenu (sans effet si une alerte est déjà en attente)")
    public AlerteStockResponse creer(@Valid @RequestBody AlerteStockRequest r, Authentication qui) {
        return service.creer(acces.moi(qui), r);
    }

    @GetMapping
    @Operation(summary = "Mes alertes : en attente si dateDisponible est vide, sinon médicament de retour")
    public List<AlerteStockResponse> lister(@RequestParam(required = false) Long userId, Authentication qui) {
        if (userId == null) return service.lister(acces.moi(qui));
        exiger(acces.estLeCompte(qui, userId));
        return service.lister(userId);
    }

    @GetMapping("/demandes")
    @Operation(summary = "Nombre de clients en attente, par médicament (pharmacien)")
    public List<DemandeStockResponse> demandes() { return service.demandes(); }

    @PatchMapping("/{id}/lue")
    @Operation(summary = "Marquer un retour en stock comme lu")
    public AlerteStockResponse lire(@PathVariable Long id, Authentication qui) {
        exiger(acces.peutGererAlerte(qui, id));
        return service.lire(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Annuler une alerte")
    public void annuler(@PathVariable Long id, Authentication qui) {
        exiger(acces.peutGererAlerte(qui, id));
        service.annuler(id);
    }

    private void exiger(boolean permis) {
        if (!permis) throw new AccessDeniedException("Cette alerte ne vous appartient pas");
    }
}
