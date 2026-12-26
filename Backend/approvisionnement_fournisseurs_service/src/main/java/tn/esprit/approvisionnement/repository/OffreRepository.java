package tn.esprit.approvisionnement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.approvisionnement.entity.Offre;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

import java.util.List;

public interface OffreRepository extends JpaRepository<Offre, Long> {

    List<Offre> findByFournisseurId(Long fournisseurId);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
              and o.quantiteDisponible > 0
              and o.dateExpiration > current_date
            """)
    List<Offre> findDisponibles();

    // les ids viennent de la recherche par nom dans le service médicament
    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
              and o.quantiteDisponible > 0
              and o.dateExpiration > current_date
              and o.medicamentId in :ids
            """)
    List<Offre> searchByMedicaments(@Param("ids") List<Long> ids);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
              and o.quantiteDisponible > 0
              and o.dateExpiration > current_date
              and lower(f.nom) like lower(concat('%', :nom, '%'))
            """)
    List<Offre> searchByFournisseur(@Param("nom") String nom);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
              and o.quantiteDisponible > 0
              and o.dateExpiration > current_date
              and f.type = :type
            """)
    List<Offre> searchByType(@Param("type") TypeFournisseur type);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
              and o.quantiteDisponible > 0
              and o.dateExpiration > current_date
              and lower(f.gouvernorat) = lower(:gouvernorat)
            """)
    List<Offre> searchByGouvernorat(@Param("gouvernorat") String gouvernorat);
}