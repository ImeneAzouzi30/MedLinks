package com.medlinks.reservationservice.repository;

import com.medlinks.reservationservice.entity.ReservationOffre;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReservationOffreRepository extends JpaRepository<ReservationOffre, Long> {
    List<ReservationOffre> findByCompteOrderByDateCreationDesc(String compte);
}