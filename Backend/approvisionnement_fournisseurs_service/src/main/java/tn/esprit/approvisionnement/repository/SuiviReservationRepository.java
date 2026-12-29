package tn.esprit.approvisionnement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.approvisionnement.entity.SuiviReservation;

public interface SuiviReservationRepository extends JpaRepository<SuiviReservation, String> {
}