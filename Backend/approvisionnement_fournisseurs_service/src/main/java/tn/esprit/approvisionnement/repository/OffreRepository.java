package tn.esprit.approvisionnement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.approvisionnement.entity.Offre;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

import java.util.List;

// tout = true : historique complet (administrateur) ; false : offres disponibles seulement
public interface OffreRepository extends JpaRepository<Offre, Long> {

    List<Offre> findByFournisseurId(Long fournisseurId);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where (:tout = true or (o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
                                    and f.statut = tn.esprit.approvisionnement.entity.StatutValidation.VALIDE
                                    and o.quantiteDisponible > 0
                                    and o.dateExpiration > current_date))
            """)
    List<Offre> findVisibles(@Param("tout") boolean tout);

    // les ids viennent de la recherche par nom dans le service médicament
    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where (:tout = true or (o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
                                    and f.statut = tn.esprit.approvisionnement.entity.StatutValidation.VALIDE
                                    and o.quantiteDisponible > 0
                                    and o.dateExpiration > current_date))
              and o.medicamentId in :ids
            """)
    List<Offre> searchByMedicaments(@Param("ids") List<Long> ids, @Param("tout") boolean tout);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where (:tout = true or (o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
                                    and f.statut = tn.esprit.approvisionnement.entity.StatutValidation.VALIDE
                                    and o.quantiteDisponible > 0
                                    and o.dateExpiration > current_date))
              and lower(f.nom) like lower(concat('%', :nom, '%'))
            """)
    List<Offre> searchByFournisseur(@Param("nom") String nom, @Param("tout") boolean tout);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where (:tout = true or (o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
                                    and f.statut = tn.esprit.approvisionnement.entity.StatutValidation.VALIDE
                                    and o.quantiteDisponible > 0
                                    and o.dateExpiration > current_date))
              and f.type = :type
            """)
    List<Offre> searchByType(@Param("type") TypeFournisseur type, @Param("tout") boolean tout);

    @Query("""
            select o from Offre o join fetch o.fournisseur f
            where (:tout = true or (o.statut = tn.esprit.approvisionnement.entity.StatutOffre.ACTIVE
                                    and f.statut = tn.esprit.approvisionnement.entity.StatutValidation.VALIDE
                                    and o.quantiteDisponible > 0
                                    and o.dateExpiration > current_date))
              and lower(f.gouvernorat) = lower(:gouvernorat)
            """)
    List<Offre> searchByGouvernorat(@Param("gouvernorat") String gouvernorat, @Param("tout") boolean tout);
}