package com.medlinks.pharmacyservice.Controller;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.StatutPharmacie;
import com.medlinks.pharmacyservice.service.PharmacieService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;


@RestController
@RequestMapping("/api/pharmacies")
@RequiredArgsConstructor
@Tag(name = "Pharmacies", description = "Gestion des pharmacies")
public class PharmacieController {
    private final PharmacieService service;

    @GetMapping("/hello")
    public String hello() { return "Pharmacy service OK"; }

    @GetMapping
    public List<PharmacieResponse> lister(@RequestParam(required = false) String ville,
                                          @RequestParam(required = false) Boolean deGarde,
                                          @RequestParam(required = false) StatutPharmacie statut) {
        return service.lister(ville, deGarde, statut);
    }

    @GetMapping("/{id}")
    public PharmacieResponse get(@PathVariable Long id) { return service.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PharmacieResponse creer(@Valid @RequestBody PharmacieRequest r) { return service.creer(r); }

    @PutMapping("/{id}")
    public PharmacieResponse modifier(@PathVariable Long id, @Valid @RequestBody PharmacieRequest r) {
        return service.modifier(id, r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) { service.supprimer(id); }

    @PatchMapping("/{id}/validate")
    public PharmacieResponse valider(@PathVariable Long id, @RequestBody ValidationRequest v) {
        return service.valider(id, v);
    }
}