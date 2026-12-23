package com.medlinks.reservationservice.repository;

import com.medlinks.reservationservice.entity.*;
import org.springframework.data.jpa.repository.*;
import java.time.LocalDateTime;
import java.util.*;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    Optional<Reservation> findByCode(String code);
    List<Reservation> findByStatutAndDateExpirationLessThanEqual(StatutReservation statut, LocalDateTime date);
    List<Reservation> findByStatutAndDateLimiteRetraitLessThanEqual(StatutReservation statut, LocalDateTime date);
    List<Reservation> findByStatutAndDateLimiteRetraitIsNull(StatutReservation statut);
    List<Reservation> findByEtatStockIn(Collection<EtatStock> etats);

    List<Reservation> findByUserIdAndMedicamentIdInAndStatutIn(
            Long userId, Collection<Long> medicamentIds, Collection<StatutReservation> statuts);

    @Query("select r from Reservation r where coalesce(r.panier, r.code) = :panier order by r.id")
    List<Reservation> duPanier(String panier);

    @Query("select r from Reservation r where (:userId is null or r.userId = :userId) "
            + "and (:pharmacieId is null or r.pharmacieId = :pharmacieId) "
            + "and (:code is null or r.code = :code or r.panier = :code) "
            + "and (:statut is null or r.statut = :statut) order by r.dateCreation desc")
    List<Reservation> rechercher(Long userId, Long pharmacieId, String code, StatutReservation statut);
}
