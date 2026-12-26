package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.dto.FournisseurDto;
import tn.esprit.approvisionnement.entity.*;
import java.util.List;

public interface IFournisseur {
    FournisseurDto addfournisseur(FournisseurDto dto, Long userId);
    List<FournisseurDto> show();
    List<FournisseurDto> searchByStatut(StatutValidation statut);
    List<FournisseurDto> searchByType(TypeFournisseur type);
    List<FournisseurDto> searchByGouvernorat(String gouvernorat);
    List<FournisseurDto> searchByNom(String nom);
    FournisseurDto updatefournisseur(Long id, FournisseurDto dto);
    FournisseurDto getfournisseurbyid(Long id);
    FournisseurDto validerfournisseur(Long id, boolean approuve);
    void deletefournisseur(Long id);
    FournisseurDto getByUserId(Long userId);

}