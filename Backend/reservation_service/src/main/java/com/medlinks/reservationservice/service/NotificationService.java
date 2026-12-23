package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.dto.NotificationResponse;
import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.exception.NotFoundException;
import com.medlinks.reservationservice.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {
    private final NotificationRepository repo;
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
        return repo.findTop100ByDestinataireAndDestinataireIdOrderByIdDesc(
                        userId != null ? Destinataire.CLIENT : Destinataire.PHARMACIE,
                        userId != null ? userId : pharmacieId)
                .stream().map(this::toResponse).toList();
    }

    public NotificationResponse lire(Long id) {
        Notification n = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Notification introuvable : " + id));
        n.setLue(true);
        return toResponse(repo.save(n));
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
            repo.save(n);
        } catch (DataAccessException e) {
            // la réservation est déjà enregistrée : une notification perdue ne doit pas la faire échouer
            log.error("Notification {} non enregistrée pour {}", type, r.getCode(), e);
        }
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getCodeReservation(), n.getMedicamentId(),
                n.getQuantite(), n.getNombre() == null ? 1 : n.getNombre(), n.getMotif(), n.getDate(), n.isLue());
    }
}
