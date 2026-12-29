package tn.esprit.approvisionnement.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.approvisionnement.entity.Fournisseur;
import tn.esprit.approvisionnement.entity.StatutValidation;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

import java.util.List;
import java.util.Optional;

public interface FournisseurRepository extends JpaRepository<Fournisseur, Long> {
    boolean existsByUserId(String userId);
    List<Fournisseur> findByStatut(StatutValidation statut);
    List<Fournisseur> findByType(TypeFournisseur type);
    List<Fournisseur> findByGouvernoratIgnoreCase(String gouvernorat);
    List<Fournisseur> findByNomContainingIgnoreCase(String nom);
    Optional<Fournisseur> findByUserId(String userId);
    boolean existsByNomIgnoreCase(String nom);
    List<Fournisseur> findByNomIgnoreCase(String nom);

}