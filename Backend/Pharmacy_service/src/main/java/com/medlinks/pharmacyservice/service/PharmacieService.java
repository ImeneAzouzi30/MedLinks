package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.exception.*;
import com.medlinks.pharmacyservice.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PharmacieService {
    private final PharmacieRepository repo;
    private final StockRepository stockRepo;

    public List<PharmacieResponse> lister(String ville, Boolean deGarde, StatutPharmacie statut) {
        return repo.findAll().stream()
                .filter(p -> ville == null || p.getVille().equalsIgnoreCase(ville))
                .filter(p -> deGarde == null || p.isDeGarde() == deGarde)
                .filter(p -> statut == null || p.getStatut() == statut)
                .map(this::toResponse).toList();
    }

    public PharmacieResponse get(Long id) { return toResponse(trouver(id)); }

    public PharmacieResponse creer(PharmacieRequest r) {
        if (repo.existsByProprietaireId(r.proprietaireId()))
            throw new ConflictException("Ce pharmacien possède déjà une pharmacie");
        Pharmacie p = new Pharmacie();
        copier(p, r);
        p.setProprietaireId(r.proprietaireId());
        return toResponse(repo.save(p));
    }

    public PharmacieResponse modifier(Long id, PharmacieRequest r) {
        Pharmacie p = trouver(id);
        copier(p, r);
        return toResponse(repo.save(p));
    }

    @Transactional
    public void supprimer(Long id) {
        Pharmacie p = trouver(id);
        stockRepo.deleteByPharmacieId(id);
        repo.delete(p);
    }

    public PharmacieResponse valider(Long id, ValidationRequest v) {
        Pharmacie p = trouver(id);
        if (v.valide()) {
            p.setStatut(StatutPharmacie.VALIDEE);
            p.setMotifRejet(null);
        } else {
            if (v.motifRejet() == null || v.motifRejet().isBlank())
                throw new IllegalArgumentException("Le motif de rejet est obligatoire");
            p.setStatut(StatutPharmacie.REJETEE);
            p.setMotifRejet(v.motifRejet());
        }
        return toResponse(repo.save(p));
    }

    Pharmacie trouver(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Pharmacie introuvable : " + id));
    }

    private void copier(Pharmacie p, PharmacieRequest r) {
        p.setNom(r.nom()); p.setAdresse(r.adresse()); p.setVille(r.ville());
        p.setTelephone(r.telephone()); p.setLatitude(r.latitude());
        p.setLongitude(r.longitude()); p.setDeGarde(r.deGarde());
    }

    private PharmacieResponse toResponse(Pharmacie p) {
        return new PharmacieResponse(p.getId(), p.getNom(), p.getAdresse(), p.getVille(),
                p.getTelephone(), p.getLatitude(), p.getLongitude(), p.isDeGarde(),
                p.getStatut(), p.getMotifRejet(), p.getProprietaireId());
    }
}