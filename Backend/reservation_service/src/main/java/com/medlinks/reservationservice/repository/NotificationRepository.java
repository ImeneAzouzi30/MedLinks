package com.medlinks.reservationservice.repository;

import com.medlinks.reservationservice.entity.Destinataire;
import com.medlinks.reservationservice.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    // les 100 dernières suffisent à l'écran
    List<Notification> findTop100ByDestinataireAndDestinataireIdOrderByIdDesc(Destinataire destinataire, Long destinataireId);
}
