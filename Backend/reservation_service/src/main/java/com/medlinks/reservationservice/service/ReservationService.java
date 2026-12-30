package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.dto.*;
import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.event.*;
import com.medlinks.reservationservice.exception.*;
import com.medlinks.reservationservice.repository.ReservationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import java.security.SecureRandom;
import java.time.*;
import java.util.*;
import java.util.function.Consumer;
import java.util.function.Predicate;
import java.util.stream.Collectors;

// pas de @Transactional : chaque save() est validé avant l'envoi du message correspondant,
// et @Version détecte les modifications simultanées
@Service
@Slf4j
public class ReservationService {
    // sans 0, O, 1 ni I, faciles à confondre au comptoir
    private static final String CARACTERES = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom HASARD = new SecureRandom();
    private static final List<StatutReservation> EN_COURS =
            List.of(StatutReservation.EN_ATTENTE, StatutReservation.CONFIRMEE);

    private final ReservationRepository repo;
    private final PharmacieClient pharmacies;
    private final CompteClient comptes;
    private final OrdonnanceClient ordonnances;
    private final ReservationPublisher publisher;
    private final NotificationService notifications;
    private final Clock horloge;
    private final Duration duree;
    private final Duration retrait;
    private final int quantiteMax;

    public ReservationService(ReservationRepository repo, PharmacieClient pharmacies, CompteClient comptes, OrdonnanceClient ordonnances,
                              ReservationPublisher publisher, NotificationService notifications, Clock horloge, @Value("${reservation.duree}") Duration duree,
                              @Value("${reservation.retrait}") Duration retrait,
                              @Value("${reservation.quantite-max}") int quantiteMax) {
        this.repo = repo;
        this.pharmacies = pharmacies;
        this.comptes = comptes;
        this.ordonnances = ordonnances;
        this.publisher = publisher;
        this.notifications = notifications;
        this.horloge = horloge;
        this.duree = duree;
        this.retrait = retrait;
        this.quantiteMax = quantiteMax;
    }

    public ReservationResponse creer(Long userId, ReservationRequest r) {
        return creerPanier(userId, new PanierRequest(r.pharmacieId(),
                List.of(new PanierRequest.Ligne(r.medicamentId(), r.quantite(), r.ordonnanceId())))).get(0);
    }

    // tous les médicaments sont réservés, ou aucun
    public List<ReservationResponse> creerPanier(Long userId, PanierRequest p) {
        List<Long> medicaments = p.lignes().stream().map(PanierRequest.Ligne::medicamentId).distinct().toList();
        if (medicaments.size() < p.lignes().size())
            throw new IllegalArgumentException("Un médicament est présent deux fois dans le panier");
        if (p.lignes().stream().anyMatch(l -> l.quantite() > quantiteMax))
            throw new IllegalArgumentException("Quantité limitée à " + quantiteMax + " par médicament");
        PharmacieClient.Pharmacie pharmacie = pharmacies.pharmacie(p.pharmacieId());
        if (!"VALIDEE".equals(pharmacie.statut()))
            throw new ConflictException("Cette pharmacie n'est pas validée");
        if (Boolean.FALSE.equals(pharmacie.actif()))
            throw new ConflictException("Cette pharmacie ne prend pas de réservations pour le moment");
        // le stock n'est pas bloqué ici : il l'est quand le pharmacien confirme
        for (PanierRequest.Ligne l : p.lignes())
            if (pharmacies.stock(p.pharmacieId(), l.medicamentId()).quantite() < l.quantite())
                throw new ConflictException("Stock insuffisant pour le médicament n° " + l.medicamentId());
        Set<Long> surOrdonnance = surOrdonnance(userId, p);
        LocalDateTime expiration = pharmacies.echeance(p.pharmacieId(), duree);
        String nomClient = comptes.nom(userId);
        List<Reservation> lignes;
        // un double clic ne doit pas passer deux fois le contrôle (suffit pour une seule instance du service)
        synchronized (this) {
            for (Reservation r : repo.findByUserIdAndMedicamentIdInAndStatutIn(userId, medicaments, EN_COURS)) {
                if (acceptee(r))
                    throw new ConflictException("Une pharmacie a déjà accepté votre demande pour le médicament n° "
                            + r.getMedicamentId());
                if (r.getPharmacieId().equals(p.pharmacieId()))
                    throw new ConflictException("Vous avez déjà une demande en cours dans cette pharmacie pour le médicament n° "
                            + r.getMedicamentId());
            }
            lignes = repo.saveAll(preparer(userId, p, surOrdonnance, nomClient, expiration));
        }
        notifications.prevenirPharmacie(lignes, TypeNotification.NOUVELLE);
        return reponses(lignes);
    }

    /** Médicaments du panier qui demandent une ordonnance ; refusés si elle manque ou n'est pas à ce client. */
    private Set<Long> surOrdonnance(Long userId, PanierRequest p) {
        List<PanierRequest.Ligne> concernees = p.lignes().stream().filter(l -> ordonnances.requise(l.medicamentId())).toList();
        for (PanierRequest.Ligne l : concernees)
            if (l.ordonnanceId() == null)
                throw new ConflictException("Joignez votre ordonnance pour le médicament n° " + l.medicamentId());
        concernees.stream().map(PanierRequest.Ligne::ordonnanceId).distinct()
                .forEach(id -> ordonnances.verifier(id, userId));
        return concernees.stream().map(PanierRequest.Ligne::medicamentId).collect(Collectors.toSet());
    }

    private List<Reservation> preparer(Long userId, PanierRequest p, Set<Long> surOrdonnance, String nomClient, LocalDateTime expiration) {
        LocalDateTime maintenant = LocalDateTime.now(horloge);
        List<Reservation> lignes = new ArrayList<>();
        for (PanierRequest.Ligne l : p.lignes()) {
            Reservation v = new Reservation();
            v.setCode(nouveauCode());
            v.setPanier(lignes.isEmpty() ? v.getCode() : lignes.get(0).getCode());
            v.setUserId(userId);
            v.setNomClient(nomClient);
            v.setPharmacieId(p.pharmacieId());
            v.setMedicamentId(l.medicamentId());
            v.setQuantite(l.quantite());
            if (surOrdonnance.contains(l.medicamentId())) v.setOrdonnanceId(l.ordonnanceId());
            v.setDateCreation(maintenant);
            v.setDateExpiration(expiration);
            lignes.add(v);
        }
        return lignes;
    }

    public ReservationResponse get(Long id) { return toResponse(trouver(id)); }

    public List<ReservationResponse> rechercher(Long userId, Long pharmacieId, String code, StatutReservation statut) {
        if (userId == null && pharmacieId == null && code == null)
            throw new IllegalArgumentException("Indiquez userId, pharmacieId ou code");
        return repo.rechercher(userId, pharmacieId, code, statut).stream().map(this::toResponse).toList();
    }

    public List<ReservationResponse> toutes() {
        return repo.findAllByOrderByDateCreationDesc().stream().map(this::toResponse).toList();
    }

    public List<ReservationResponse> parOrdonnance(String ordonnanceId, Predicate<Reservation> visible) {
        return repo.findByOrdonnanceId(ordonnanceId).stream().filter(visible).map(this::toResponse).toList();
    }

    public StatistiquesResponse statistiques() {
        return new StatistiquesResponse(repo.nombre(), repo.parStatut(), repo.plusDemandes(Limit.of(5)));
    }

    public ReservationResponse decider(Long id, DecisionRequest d) {
        return decider(List.of(trouver(id)), d).get(0);
    }

    // porte sur les médicaments du panier encore en attente : le pharmacien peut en avoir déjà refusé un
    public List<ReservationResponse> deciderPanier(String panier, DecisionRequest d) {
        return decider(duPanier(panier), d);
    }

    // acceptée tant que la réservation n'a pas expiré, même si la date limite vient de passer : le client est au comptoir
    public ReservationResponse remettre(Long id) { return remettre(List.of(trouver(id))).get(0); }

    public List<ReservationResponse> remettrePanier(String panier) { return remettre(duPanier(panier)); }

    // par la pharmacie, après confirmation : le client a téléphoné, ou les boîtes ne sont plus disponibles
    public ReservationResponse annulerParPharmacie(Long id, AnnulationRequest a) {
        return annulerParPharmacie(List.of(trouver(id)), a).get(0);
    }

    public List<ReservationResponse> annulerPanierParPharmacie(String panier, AnnulationRequest a) {
        return annulerParPharmacie(duPanier(panier), a);
    }

    // par le client, jusqu'au retrait
    public void annuler(Long id) { annuler(List.of(trouver(id))); }

    public void annulerPanier(String panier) { annuler(duPanier(panier)); }

    // le client vide sa liste ; rien n'est effacé, la pharmacie garde son historique
    public void masquer(List<Long> ids) {
        List<Reservation> lignes = repo.findAllById(ids);
        if (lignes.isEmpty()) throw new NotFoundException("Réservation introuvable");
        if (lignes.stream().anyMatch(r -> EN_COURS.contains(r.getStatut())))
            throw new ConflictException("Une réservation en cours ne peut pas être supprimée : annulez-la d'abord");
        lignes.forEach(r -> r.setMasquee(true));
        repo.saveAll(lignes);
    }

    private List<ReservationResponse> decider(List<Reservation> toutes, DecisionRequest d) {
        List<Reservation> lignes = enAttente(toutes);
        if (!d.confirmee()) {
            if (d.motifRefus() == null || d.motifRefus().isBlank())
                throw new IllegalArgumentException("Le motif de refus est obligatoire");
            lignes.forEach(r -> r.setMotifRefus(d.motifRefus()));
            lignes = terminer(lignes, StatutReservation.REFUSEE);
            notifications.prevenirClient(lignes, TypeNotification.REFUSEE);
            return reponses(lignes);
        }
        if (lignes.stream().anyMatch(r -> r.getEtatStock() == EtatStock.DEMANDE))
            throw new ConflictException("La confirmation est déjà en cours, patientez un instant");
        List<Reservation> aBloquer = lignes.stream().filter(r -> r.getEtatStock() == EtatStock.AUCUN).toList();
        // premier contrôle pour répondre vite ; le blocage par Pharmacy_service fait foi
        for (Reservation r : aBloquer)
            if (pharmacies.stock(r.getPharmacieId(), r.getMedicamentId()).quantite() < r.getQuantite())
                throw new ConflictException("Stock insuffisant pour le médicament n° " + r.getMedicamentId()
                        + ". Mettez votre stock à jour, ou refusez-le.");
        LocalDateTime limite = pharmacies.echeance(lignes.get(0).getPharmacieId(), retrait);
        lignes.forEach(r -> r.setDateLimiteRetrait(limite));
        // stock déjà bloqué : demande faite avant ce fonctionnement
        if (aBloquer.isEmpty()) return reponses(confirmer(lignes));
        aBloquer.forEach(r -> r.setEtatStock(EtatStock.DEMANDE));
        lignes = repo.saveAll(lignes);
        lignes.stream().filter(r -> r.getEtatStock() == EtatStock.DEMANDE).forEach(publisher::publier);
        return reponses(lignes);
    }

    // les boîtes sont mises de côté : le client peut venir
    private List<Reservation> confirmer(List<Reservation> lignes) {
        lignes.forEach(r -> r.setStatut(StatutReservation.CONFIRMEE));
        List<Reservation> confirmees = repo.saveAll(lignes);
        notifications.prevenirClient(confirmees, TypeNotification.CONFIRMEE);
        confirmees.stream().filter(r -> r.getOrdonnanceId() != null).forEach(publisher::ordonnanceAcceptee);
        return confirmees;
    }

    // confirmée, ou en train de l'être : la date limite est posée dès que le pharmacien accepte
    // (l'état du stock ne suffit pas : les demandes d'avant décembre 2026 bloquaient déjà les boîtes)
    private boolean acceptee(Reservation r) {
        return r.getStatut() == StatutReservation.CONFIRMEE || r.getDateLimiteRetrait() != null;
    }

    private List<ReservationResponse> remettre(List<Reservation> toutes) {
        List<Reservation> lignes = confirmees(toutes);
        LocalDateTime maintenant = LocalDateTime.now(horloge);
        lignes.forEach(r -> {
            r.setStatut(StatutReservation.RETIREE);
            r.setDateRetrait(maintenant);
        });
        lignes = repo.saveAll(lignes);
        // les boîtes ne sont plus mises de côté
        lignes.forEach(publisher::publier);
        return reponses(lignes);
    }

    private List<ReservationResponse> annulerParPharmacie(List<Reservation> toutes, AnnulationRequest a) {
        List<Reservation> lignes = confirmees(toutes);
        lignes.forEach(r -> r.setMotifRefus(a.motif().trim()));
        lignes = terminer(lignes, StatutReservation.ANNULEE);
        notifications.prevenirClient(lignes, TypeNotification.ANNULEE);
        return reponses(lignes);
    }

    private void annuler(List<Reservation> toutes) {
        List<Reservation> lignes = new ArrayList<>(avecStatut(toutes, StatutReservation.CONFIRMEE));
        if (lignes.isEmpty() || !avecStatut(toutes, StatutReservation.EN_ATTENTE).isEmpty())
            lignes.addAll(enAttente(toutes));
        notifications.prevenirPharmacie(terminer(lignes, StatutReservation.ANNULEE), TypeNotification.ANNULEE);
    }

    public void traiterReponseStock(StockEvent e) {
        Reservation r = repo.findByCode(e.codeReservation()).orElse(null);
        if (r == null) {
            log.warn("{} reçu pour une réservation inconnue : {}", e.type(), e.codeReservation());
            return;
        }
        // une réponse déjà traitée, ou dépassée par une annulation, est ignorée
        switch (e.type()) {
            case "StockReserved" -> {
                if (r.getEtatStock() != EtatStock.DEMANDE) return;
                r.setEtatStock(EtatStock.BLOQUE);
            }
            case "StockRefused" -> {
                if (r.getEtatStock() != EtatStock.DEMANDE) return;
                r.setEtatStock(EtatStock.REFUSE);
                r.setStatut(StatutReservation.REFUSEE);
                r.setMotifRefus("Stock insuffisant");
            }
            case "StockReleased" -> {
                if (r.getEtatStock() != EtatStock.A_LIBERER) return;
                r.setEtatStock(EtatStock.LIBERE);
            }
            case "StockCollected" -> {
                if (r.getStatut() != StatutReservation.RETIREE || r.getEtatStock() != EtatStock.BLOQUE) return;
                r.setEtatStock(EtatStock.REMIS);
            }
            default -> throw new IllegalArgumentException("Type d'événement inconnu : " + e.type());
        }
        r = repo.save(r);
        if (r.getEtatStock() == EtatStock.LIBERE || r.getEtatStock() == EtatStock.REMIS) return;
        if (r.getEtatStock() == EtatStock.REFUSE) notifications.prevenirClient(List.of(r), TypeNotification.REFUSEE);
        // le client n'est prévenu qu'une fois tout le panier traité
        List<Reservation> pretes = bloquees(avecStatut(duPanier(r.codePanier()), StatutReservation.EN_ATTENTE));
        if (!pretes.isEmpty()) confirmer(pretes);
    }

    // confirmée mais jamais retirée : les boîtes reviennent en stock
    public void expirerNonRetirees() {
        LocalDateTime maintenant = LocalDateTime.now(horloge);
        // confirmées avant l'ajout du délai : il commence maintenant
        parPanier(repo.findByStatutAndDateLimiteRetraitIsNull(StatutReservation.CONFIRMEE), lignes -> {
            lignes.forEach(r -> r.setDateLimiteRetrait(maintenant.plus(retrait)));
            repo.saveAll(lignes);
        });
        parPanier(repo.findByStatutAndDateLimiteRetraitLessThanEqual(StatutReservation.CONFIRMEE, maintenant), lignes -> {
            List<Reservation> expirees = terminer(lignes, StatutReservation.EXPIREE);
            notifications.prevenirClient(expirees, TypeNotification.NON_RETIREE);
            notifications.prevenirPharmacie(expirees, TypeNotification.NON_RETIREE);
        });
    }

    // pharmacie rejetée ou supprimée : le client ne doit pas s'y déplacer
    public void annulerPharmaciesRetirees() {
        for (Long id : repo.pharmacies(EN_COURS)) {
            try {
                if (!retiree(id)) continue;
            } catch (ServiceIndisponibleException e) {
                return; // revu au prochain passage
            }
            parPanier(repo.findByPharmacieIdAndStatutIn(id, EN_COURS), lignes -> {
                lignes.forEach(r -> r.setMotifRefus("Cette pharmacie n'est plus disponible sur MedLinks"));
                notifications.prevenirClient(terminer(lignes, StatutReservation.ANNULEE), TypeNotification.ANNULEE);
            });
        }
    }

    // en attente ou désactivée, elle peut encore remettre les boîtes déjà promises
    private boolean retiree(Long pharmacieId) {
        try {
            return "REJETEE".equals(pharmacies.pharmacie(pharmacieId).statut());
        } catch (NotFoundException e) {
            return true;
        }
    }

    private void parPanier(List<Reservation> liste, Consumer<List<Reservation>> action) {
        liste.stream().collect(Collectors.groupingBy(Reservation::codePanier)).forEach((panier, lignes) -> {
            try {
                action.accept(lignes);
            } catch (OptimisticLockingFailureException e) {
                log.info("Réservation {} modifiée entre-temps, revue au prochain passage", panier);
            }
        });
    }

    // RabbitMQ ou Pharmacy_service arrêté : on redemande jusqu'à obtenir une réponse
    public void relancer() {
        repo.findByEtatStockIn(List.of(EtatStock.DEMANDE, EtatStock.A_LIBERER)).forEach(publisher::publier);
        repo.findByStatutAndEtatStock(StatutReservation.RETIREE, EtatStock.BLOQUE).forEach(publisher::publier);
    }

    private List<Reservation> terminer(List<Reservation> lignes, StatutReservation statut) {
        lignes.forEach(r -> {
            r.setStatut(statut);
            // jamais confirmée : aucun stock à rendre
            if (r.getEtatStock() != EtatStock.AUCUN) r.setEtatStock(EtatStock.A_LIBERER);
        });
        // saveAll : tout le panier change, ou rien
        List<Reservation> terminees = repo.saveAll(lignes);
        terminees.stream().filter(r -> r.getEtatStock() == EtatStock.A_LIBERER).forEach(publisher::publier);
        return terminees;
    }

    private List<Reservation> enAttente(List<Reservation> toutes) {
        List<Reservation> lignes = avecStatut(toutes, StatutReservation.EN_ATTENTE);
        if (lignes.isEmpty())
            throw new ConflictException("Cette réservation n'est plus en attente : " + toutes.get(0).getStatut());
        return lignes;
    }

    private List<Reservation> confirmees(List<Reservation> toutes) {
        List<Reservation> lignes = avecStatut(toutes, StatutReservation.CONFIRMEE);
        if (lignes.isEmpty())
            throw new ConflictException("Cette réservation n'est pas confirmée, ou elle est déjà terminée : "
                    + toutes.get(0).getStatut());
        return lignes;
    }

    private List<Reservation> avecStatut(List<Reservation> lignes, StatutReservation statut) {
        return lignes.stream().filter(r -> r.getStatut() == statut).toList();
    }

    // médicaments mis de côté : aucun tant qu'il manque une réponse de Pharmacy_service
    private List<Reservation> bloquees(List<Reservation> lignes) {
        if (lignes.stream().anyMatch(r -> r.getEtatStock() == EtatStock.DEMANDE)) return List.of();
        return lignes.stream().filter(r -> r.getEtatStock() == EtatStock.BLOQUE).toList();
    }

    private List<Reservation> duPanier(String panier) {
        List<Reservation> lignes = repo.duPanier(panier);
        if (lignes.isEmpty()) throw new NotFoundException("Réservation introuvable : " + panier);
        return lignes;
    }

    private Reservation trouver(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Réservation introuvable : " + id));
    }

    private String nouveauCode() {
        StringBuilder code = new StringBuilder("R-");
        for (int i = 0; i < 8; i++) code.append(CARACTERES.charAt(HASARD.nextInt(CARACTERES.length())));
        return code.toString();
    }

    private List<ReservationResponse> reponses(List<Reservation> lignes) {
        return lignes.stream().map(this::toResponse).toList();
    }

    private ReservationResponse toResponse(Reservation r) {
        return new ReservationResponse(r.getId(), r.getCode(), r.codePanier(), r.getUserId(), r.getNomClient(), r.getPharmacieId(),
                r.getMedicamentId(), r.getQuantite(), r.getOrdonnanceId(), r.getStatut(), r.getEtatStock() == EtatStock.BLOQUE,
                r.getStatut() == StatutReservation.EN_ATTENTE && r.getEtatStock() == EtatStock.DEMANDE, r.getMotifRefus(), r.getDateCreation(), r.getDateExpiration(),
                r.getDateLimiteRetrait(), r.getDateRetrait(), r.isMasquee());
    }
}
