package com.medlinks.reservationservice.repository;

import com.medlinks.reservationservice.dto.StatistiquesResponse.*;
import com.medlinks.reservationservice.entity.*;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.*;
import java.time.LocalDateTime;
import java.util.*;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    List<Reservation> findAllByOrderByDateCreationDesc();
    Optional<Reservation> findByCode(String code);
    List<Reservation> findByOrdonnanceId(String ordonnanceId);
    List<Reservation> findByStatutAndDateLimiteRetraitLessThanEqual(StatutReservation statut, LocalDateTime date);
    List<Reservation> findByStatutAndDateLimiteRetraitIsNull(StatutReservation statut);
    List<Reservation> findByEtatStockIn(Collection<EtatStock> etats);

    List<Reservation> findByStatutAndEtatStock(StatutReservation statut, EtatStock etat);
    List<Reservation> findByPharmacieIdAndStatutIn(Long pharmacieId, Collection<StatutReservation> statuts);

    @Query("select distinct r.pharmacieId from Reservation r where r.statut in :statuts")
    List<Long> pharmacies(Collection<StatutReservation> statuts);

    @Query("select r from Reservation r where coalesce(r.panier, r.code) in :paniers and r.statut in :statuts")
    List<Reservation> desPaniers(Collection<String> paniers, Collection<StatutReservation> statuts);

    List<Reservation> findByUserIdAndMedicamentIdInAndStatutIn(
            Long userId, Collection<Long> medicamentIds, Collection<StatutReservation> statuts);

    @Query("select r from Reservation r where coalesce(r.panier, r.code) = :panier order by r.id")
    List<Reservation> duPanier(String panier);

    @Query("select count(distinct coalesce(r.panier, r.code)) from Reservation r")
    long nombre();

    @Query("select new com.medlinks.reservationservice.dto.StatistiquesResponse$ParStatut("
            + "r.statut, count(distinct coalesce(r.panier, r.code))) from Reservation r group by r.statut")
    List<ParStatut> parStatut();

    @Query("select new com.medlinks.reservationservice.dto.StatistiquesResponse$Demande("
            + "r.medicamentId, count(r), sum(r.quantite)) from Reservation r "
            + "group by r.medicamentId order by count(r) desc, sum(r.quantite) desc, r.medicamentId")
    List<Demande> plusDemandes(Limit limite);

    @Query("select r from Reservation r where (:userId is null or r.userId = :userId) "
            + "and (:pharmacieId is null or r.pharmacieId = :pharmacieId) "
            + "and (:code is null or r.code = :code or r.panier = :code) "
            + "and (:statut is null or r.statut = :statut) order by r.dateCreation desc")
    List<Reservation> rechercher(Long userId, Long pharmacieId, String code, StatutReservation statut);
}
