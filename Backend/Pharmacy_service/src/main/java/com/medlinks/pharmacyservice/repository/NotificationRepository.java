package com.medlinks.pharmacyservice.repository;

import com.medlinks.pharmacyservice.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByPharmacieIdOrderByIdDesc(Long pharmacieId);
    Optional<Notification> findByIdAndPharmacieId(Long id, Long pharmacieId);
    void deleteByPharmacieId(Long pharmacieId);
}
