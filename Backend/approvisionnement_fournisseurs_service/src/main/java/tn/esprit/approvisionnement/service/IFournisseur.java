package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.dto.FournisseurDto;
import tn.esprit.approvisionnement.entity.StatutValidation;
import tn.esprit.approvisionnement.entity.TypeFournisseur;

import java.util.List;

public interface IFournisseur {
    FournisseurDto addfournisseur(FournisseurDto dto, String userId);
    FournisseurDto getByUserId(String userId);
    FournisseurDto updatefournisseur(FournisseurDto dto, String userId);
    void deletefournisseur(String userId);

    List<FournisseurDto> show();
    List<FournisseurDto> searchByStatut(StatutValidation statut);
    List<FournisseurDto> searchByType(TypeFournisseur type);
    List<FournisseurDto> searchByGouvernorat(String gouvernorat);
    List<FournisseurDto> searchByNom(String nom);

    FournisseurDto validerfournisseur(String nom);
    FournisseurDto desactiverfournisseur(String nom);
}