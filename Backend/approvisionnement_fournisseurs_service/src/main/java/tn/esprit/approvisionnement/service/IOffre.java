package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.dto.MedicamentChoix;
import tn.esprit.approvisionnement.dto.NouveauMedicamentDto;
import tn.esprit.approvisionnement.dto.OffreDto;
import tn.esprit.approvisionnement.dto.OffreModificationDto;
import tn.esprit.approvisionnement.entity.StatutOffre;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

import java.util.List;

public interface IOffre {
    // fournisseur connecté
    List<MedicamentChoix> chercherMedicaments(String nom);
    MedicamentChoix ajouterMedicament(NouveauMedicamentDto dto, String userId);
    OffreDto addoffre(OffreDto dto, String userId);
    OffreDto updateoffre(Long id, OffreModificationDto dto, String userId);
    OffreDto changerstatut(Long id, StatutOffre statut, String userId);
    void deleteoffre(Long id, String userId);
    List<OffreDto> mesoffres(String userId);

    // consultation (tout = true pour l'administrateur)
    List<OffreDto> show(boolean tout);
    OffreDto getoffrebyid(Long id, boolean tout);
    List<OffreDto> searchByMedicament(String nom, boolean tout);
    List<OffreDto> searchByFournisseur(String nom, boolean tout);
    List<OffreDto> searchByType(TypeFournisseur type, boolean tout);
    List<OffreDto> searchByGouvernorat(String gouvernorat, boolean tout);
}