package com.medlinks.reservationservice.repository;

import com.medlinks.reservationservice.entity.ReservationOffre;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReservationOffreRepository extends JpaRepository<ReservationOffre, Long> {
    List<ReservationOffre> findByCompteOrderByDateCreationDesc(String compte);
    List<ReservationOffre> findByOffreIdInOrderByDateCreationDesc(Collection<Long> offreIds);
    List<ReservationOffre> findAllByOrderByDateCreationDesc();

    Optional<ReservationOffre> findByReference(String reference);

    List<ReservationOffre> findByEnvoiEnAttenteTrue();

    @Transactional
    @Modifying
    @Query("update ReservationOffre r set r.envoiEnAttente = false where r.id = :id")
    void marquerEnvoye(@Param("id") Long id);
}