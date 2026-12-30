package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.*;
import com.medlinks.pharmacyservice.entity.*;
import com.medlinks.pharmacyservice.event.DecisionPrise;
import com.medlinks.pharmacyservice.exception.*;
import com.medlinks.pharmacyservice.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PharmacieService {
    private final PharmacieRepository repo;
    private final StockRepository stockRepo;
    private final GardeService gardeService;
    private final NotificationService notifications;
    private final PieceService pieces;
    private final ApplicationEventPublisher evenements;
    private final Clock horloge;

    public List<PharmacieResponse> lister(String ville, TypePharmacie typePharmacie, Boolean gardeActive,
                                          StatutPharmacie statut, Boolean actif) {
        return repo.findAll().stream()
                .filter(p -> ville == null || p.getVille().equalsIgnoreCase(ville))
                .filter(p -> typePharmacie == null || p.getTypePharmacie() == typePharmacie)
                .filter(p -> gardeActive == null || gardeService.estDeGarde(p) == gardeActive)
                .filter(p -> statut == null || p.getStatut() == statut)
                .filter(p -> actif == null || p.isActif() == actif)
                .map(this::toResponse).toList();
    }

    public List<DisponibiliteResponse> disponibilites(Long medicamentId, String ville) {
        return stockRepo.trouverDisponibles(medicamentId, StatutPharmacie.VALIDEE).stream()
                .map(Stock::getPharmacie)
                .filter(p -> ville == null || p.getVille().equalsIgnoreCase(ville))
                .map(p -> new DisponibiliteResponse(p.getId(), p.getNom(), p.getAdresse(), p.getVille(),
                        p.getTelephone(), p.getLatitude(), p.getLongitude(), p.getTypePharmacie(),
                        gardeService.estDeGarde(p), gardeService.libelle(p),
                        gardeService.ouverture(p), gardeService.fermeture(p), p.getJourRepos(), gardeService.estOuverte(p)))
                .toList();
    }

    public PharmacieResponse get(Long id) { return toResponse(trouver(id)); }

    public EcheanceResponse echeance(Long id, Duration duree) {
        return new EcheanceResponse(gardeService.echeance(trouver(id), duree));
    }

    public DossierResponse dossier(Long id) {
        Pharmacie p = trouver(id);
        PharmacienRequest pharmacien = p.getNumeroOrdre() == null ? null
                : new PharmacienRequest(p.getPharmacienNom(), p.getPharmacienPrenom(), p.getPharmacienEmail(),
                        p.getPharmacienTelephone(), p.getNumeroOrdre());
        return new DossierResponse(toResponse(p), pharmacien, p.getDateDemande(), p.getDateDecision());
    }

    public PharmacieResponse creer(Long proprietaireId, PharmacieRequest r) {
        if (repo.existsByProprietaireId(proprietaireId))
            throw new ConflictException("Ce pharmacien possède déjà une pharmacie");
        if (repo.existsByNumeroOrdre(numeroOrdre(r))) throw ordreDejaUtilise();
        Pharmacie p = new Pharmacie();
        copier(p, r);
        p.setProprietaireId(proprietaireId);
        demander(p);
        return toResponse(repo.save(p));
    }

    public PharmacieResponse modifier(Long id, PharmacieRequest r) {
        Pharmacie p = trouver(id);
        if (repo.existsByNumeroOrdreAndIdNot(numeroOrdre(r), id)) throw ordreDejaUtilise();
        List<Object> avant = donneesVerifiees(p);
        copier(p, r);
        // rejetée : la correction vaut nouvelle demande ; validée : ce que l'administrateur a vérifié a changé
        if (p.getStatut() == StatutPharmacie.REJETEE
                || p.getStatut() == StatutPharmacie.VALIDEE && !avant.equals(donneesVerifiees(p)))
            demander(p);
        return toResponse(repo.save(p));
    }

    public PharmacieResponse rattacher(Long id, Long proprietaireId) {
        Pharmacie p = trouver(id);
        if (proprietaireId.equals(p.getProprietaireId())) return toResponse(p);
        if (repo.existsByProprietaireId(proprietaireId))
            throw new ConflictException("Ce pharmacien possède déjà une pharmacie");
        p.setProprietaireId(proprietaireId);
        return toResponse(repo.save(p));
    }

    @Transactional
    public void supprimer(Long id) {
        Pharmacie p = trouver(id);
        stockRepo.deleteByPharmacieId(id);
        notifications.supprimer(id);
        repo.delete(p);
        pieces.supprimer(id);
    }

    // décision et notification sont enregistrées ensemble ou pas du tout
    @Transactional
    public PharmacieResponse valider(Long id, ValidationRequest v) {
        Pharmacie p = trouver(id);
        if (v.valide()) {
            if (p.getNumeroOrdre() == null)
                throw new ConflictException("Dossier incomplet : les coordonnées du pharmacien manquent");
            if (!pieces.completes(id))
                throw new ConflictException("Dossier incomplet : l'autorisation d'ouverture et le diplôme sont obligatoires");
            p.setStatut(StatutPharmacie.VALIDEE);
            p.setMotifRejet(null);
            notifications.notifier(id, TypeNotification.VALIDATION, "Les clients peuvent maintenant la voir et réserver.");
        } else {
            if (v.motifRejet() == null || v.motifRejet().isBlank())
                throw new IllegalArgumentException("Le motif de rejet est obligatoire");
            p.setStatut(StatutPharmacie.REJETEE);
            p.setMotifRejet(v.motifRejet());
            p.setDejaValidee(false);
            notifications.notifier(id, TypeNotification.REJET, v.motifRejet());
        }
        p.setDateDecision(LocalDateTime.now(horloge));
        p = repo.save(p);
        evenements.publishEvent(new DecisionPrise(p.getPharmacienEmail(), p.getNom(), v.valide(), p.getMotifRejet()));
        return toResponse(p);
    }

    public PharmacieResponse changerActivation(Long id, ActivationRequest a) {
        Pharmacie p = trouver(id);
        p.setActif(a.actif());
        return toResponse(repo.save(p));
    }

    public PharmacieResponse changerGarde(Long id, GardeRequest g) {
        Pharmacie p = trouver(id);
        gardeService.changerGarde(p, g.gardeActive());
        return toResponse(repo.save(p));
    }

    Pharmacie trouver(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Pharmacie introuvable : " + id));
    }

    // le motif du rejet précédent est conservé : l'administrateur vérifie qu'il est corrigé
    private void demander(Pharmacie p) {
        if (p.getStatut() == StatutPharmacie.VALIDEE) p.setDejaValidee(true);
        p.setStatut(StatutPharmacie.EN_ATTENTE);
        p.setDateDemande(LocalDateTime.now(horloge));
        p.setDateDecision(null);
    }

    // les téléphones et l'e-mail peuvent changer sans nouvelle vérification
    private List<Object> donneesVerifiees(Pharmacie p) {
        return Arrays.asList(p.getNom(), p.getAdresse(), p.getVille(), p.getLatitude(), p.getLongitude(),
                p.getTypePharmacie(), p.getPharmacienNom(), p.getPharmacienPrenom(), p.getNumeroOrdre());
    }

    private String numeroOrdre(PharmacieRequest r) { return r.pharmacien().numeroOrdre().trim().toUpperCase(); }

    private ConflictException ordreDejaUtilise() {
        return new ConflictException("Ce numéro d'inscription à l'Ordre est déjà associé à une pharmacie");
    }

    private void copier(Pharmacie p, PharmacieRequest r) {
        p.setJourRepos(r.jourRepos());
        p.setNom(r.nom()); p.setAdresse(r.adresse()); p.setVille(r.ville());
        p.setTelephone(r.telephone()); p.setLatitude(r.latitude());
        p.setLongitude(r.longitude()); gardeService.changerType(p, r.typePharmacie());
        PharmacienRequest f = r.pharmacien();
        p.setPharmacienNom(f.nom()); p.setPharmacienPrenom(f.prenom()); p.setPharmacienEmail(f.email());
        p.setPharmacienTelephone(f.telephone()); p.setNumeroOrdre(numeroOrdre(r));
    }

    private PharmacieResponse toResponse(Pharmacie p) {
        return new PharmacieResponse(p.getId(), p.getNom(), p.getAdresse(), p.getVille(),
                p.getTelephone(), p.getLatitude(), p.getLongitude(), p.getTypePharmacie(),
                gardeService.estDeGarde(p), p.getGardeExpireLe(), gardeService.libelle(p),
                p.getStatut(), p.getMotifRejet(), p.isDejaValidee(), p.getProprietaireId(), p.isActif(),
                gardeService.ouverture(p), gardeService.fermeture(p), p.getJourRepos(), gardeService.estOuverte(p));
    }
}