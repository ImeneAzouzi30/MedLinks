package com.medlinks.pharmacyservice.controller;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.service.StockService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/pharmacies/{pharmacieId}/stocks")
@RequiredArgsConstructor
@Tag(name = "Stocks")
public class StockController {
    private final StockService service;

    @GetMapping
    public List<StockResponse> lister(@PathVariable Long pharmacieId,
                                      @RequestParam(required = false) Boolean alerte) {
        return service.lister(pharmacieId, alerte);
    }

    @GetMapping("/{medicamentId}")
    public StockResponse get(@PathVariable Long pharmacieId, @PathVariable Long medicamentId) {
        return service.get(pharmacieId, medicamentId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StockResponse ajouter(@PathVariable Long pharmacieId, @Valid @RequestBody StockRequest r) {
        return service.ajouter(pharmacieId, r);
    }

    @PatchMapping("/{medicamentId}")
    public StockResponse modifier(@PathVariable Long pharmacieId, @PathVariable Long medicamentId,
                                  @Valid @RequestBody StockUpdateRequest r) {
        return service.modifier(pharmacieId, medicamentId, r);
    }

    @DeleteMapping("/{medicamentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long pharmacieId, @PathVariable Long medicamentId) {
        service.supprimer(pharmacieId, medicamentId);
    }
}