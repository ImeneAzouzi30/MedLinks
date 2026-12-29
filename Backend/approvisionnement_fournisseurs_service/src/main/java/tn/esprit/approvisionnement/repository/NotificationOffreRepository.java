package tn.esprit.approvisionnement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.approvisionnement.entity.NotificationOffre;

import java.util.List;

public interface NotificationOffreRepository extends JpaRepository<NotificationOffre, Long> {
    boolean existsByCle(String cle);

    List<NotificationOffre> findTop100ByDestinataireOrAudienceOrderByIdDesc(String destinataire, String audience);
}