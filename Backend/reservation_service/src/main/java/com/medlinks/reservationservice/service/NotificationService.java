package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.dto.NotificationResponse;
import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.exception.NotFoundException;
import com.medlinks.reservationservice.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {
    private final NotificationRepository repo;
    private final ReservationRepository reservations;
    private final NotificationDirecte direct;
    private final Clock horloge;

    // une seule notification pour tous les médicaments d'un même panier
    public void prevenirClient(List<Reservation> lignes, TypeNotification type) {
        notifier(Destinataire.CLIENT, lignes.get(0).getUserId(), lignes, type);
    }

    public void prevenirPharmacie(List<Reservation> lignes, TypeNotification type) {
        notifier(Destinataire.PHARMACIE, lignes.get(0).getPharmacieId(), lignes, type);
    }

    public List<NotificationResponse> lister(Long userId, Long pharmacieId) {
        if ((userId == null) == (pharmacieId == null))
            throw new IllegalArgumentException("Indiquez userId ou pharmacieId");
        List<Notification> liste = repo.findTop100ByDestinataireAndDestinataireIdOrderByIdDesc(
                        userId != null ? Destinataire.CLIENT : Destinataire.PHARMACIE,
                        userId != null ? userId : pharmacieId);
        Set<String> actuelles = actuelles(liste);
        return liste.stream().map(n -> toResponse(n, n.isLue() || depassee(n, actuelles))).toList();
    }

    public NotificationResponse lire(Long id) {
        Notification n = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Notification introuvable : " + id));
        n.setLue(true);
        return toResponse(repo.save(n), true);
    }

    // « présentez ce code » ou « nouvelle demande » n'ont plus de sens quand la réservation a changé d'état :
    // calculé à la lecture, le message reste dans la liste mais n'est plus signalé
    private boolean depassee(Notification n, Set<String> actuelles) {
        return attendu(n.getType()) != null && !actuelles.contains(n.getCodeReservation() + attendu(n.getType()));
    }

    private StatutReservation attendu(TypeNotification type) {
        return switch (type) {
            case NOUVELLE -> StatutReservation.EN_ATTENTE;
            case CONFIRMEE -> StatutReservation.CONFIRMEE;
            default -> null;
        };
    }

    // code du panier suivi du statut, pour les notifications non lues qui en dépendent
    private Set<String> actuelles(List<Notification> liste) {
        Set<String> paniers = liste.stream().filter(n -> !n.isLue() && attendu(n.getType()) != null)
                .map(Notification::getCodeReservation).collect(Collectors.toSet());
        if (paniers.isEmpty()) return Set.of();
        return reservations.desPaniers(paniers, List.of(StatutReservation.EN_ATTENTE, StatutReservation.CONFIRMEE)).stream()
                .map(r -> r.codePanier() + r.getStatut()).collect(Collectors.toSet());
    }

    private void notifier(Destinataire destinataire, Long destinataireId, List<Reservation> lignes, TypeNotification type) {
        Reservation r = lignes.get(0);
        Notification n = new Notification();
        n.setDestinataire(destinataire);
        n.setDestinataireId(destinataireId);
        n.setType(type);
        n.setCodeReservation(r.codePanier());
        n.setMedicamentId(r.getMedicamentId());
        n.setQuantite(r.getQuantite());
        n.setNombre(lignes.size());
        n.setMotif(r.getMotifRefus());
        n.setDate(LocalDateTime.now(horloge));
        try {
            n = repo.save(n);
            direct.envoyer(destinataire, destinataireId, toResponse(n, false));
        } catch (DataAccessException e) {
            // la réservation est déjà enregistrée : une notification perdue ne doit pas la faire échouer
            log.error("Notification {} non enregistrée pour {}", type, r.getCode(), e);
        }
    }

    private NotificationResponse toResponse(Notification n, boolean lue) {
        return new NotificationResponse(n.getId(), n.getType(), n.getCodeReservation(), n.getMedicamentId(),
                n.getQuantite(), n.getNombre() == null ? 1 : n.getNombre(), n.getMotif(), n.getDate(), lue);
    }
}
