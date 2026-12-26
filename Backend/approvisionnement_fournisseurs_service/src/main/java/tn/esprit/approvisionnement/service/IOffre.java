package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.dto.*;
import tn.esprit.approvisionnement.entity.*;
import java.util.List;

public interface IOffre {
    List<MedicamentChoix> chercherMedicaments(String nom);
    MedicamentChoix ajouterMedicament(NouveauMedicamentDto dto, Long userId);
    OffreDto addoffre(OffreDto o, Long userId);
    OffreDto updateoffre(Long id, OffreModificationDto o, Long userId);
    OffreDto changerstatut(Long id, StatutOffre statut, Long userId);
    void deleteoffre(Long id, Long userId);
    List<OffreDto> show();
    OffreDto getoffrebyid(Long id);
    List<OffreDto> offresdufournisseur(Long fournisseurId);
    List<OffreDto> mesoffres(Long userId);
    List<OffreDto> searchByMedicament(String nom);
    List<OffreDto> searchByFournisseur(String nom);
    List<OffreDto> searchByType(TypeFournisseur type);
    List<OffreDto> searchByGouvernorat(String gouvernorat);
}