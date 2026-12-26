package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.dto.NotificationResponse;
import com.medlinks.pharmacyservice.entity.Notification;
import com.medlinks.pharmacyservice.entity.TypeNotification;
import com.medlinks.pharmacyservice.exception.NotFoundException;
import com.medlinks.pharmacyservice.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository repo;
    private final Clock horloge;

    public void notifier(Long pharmacieId, TypeNotification type, String message) {
        Notification n = new Notification();
        n.setPharmacieId(pharmacieId);
        n.setType(type);
        n.setMessage(message);
        n.setDate(LocalDateTime.now(horloge));
        repo.save(n);
    }

    public List<NotificationResponse> lister(Long pharmacieId) {
        return repo.findByPharmacieIdOrderByIdDesc(pharmacieId).stream().map(this::toResponse).toList();
    }

    public NotificationResponse lire(Long pharmacieId, Long id) {
        Notification n = repo.findByIdAndPharmacieId(id, pharmacieId)
                .orElseThrow(() -> new NotFoundException("Notification introuvable : " + id));
        n.setLue(true);
        return toResponse(repo.save(n));
    }

    public void supprimer(Long pharmacieId) { repo.deleteByPharmacieId(pharmacieId); }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getMessage(), n.getDate(), n.isLue());
    }
}
