package tn.esprit.approvisionnement.service;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.approvisionnement.client.*;
import tn.esprit.approvisionnement.dto.*;
import tn.esprit.approvisionnement.entity.*;
import tn.esprit.approvisionnement.exception.*;
import tn.esprit.approvisionnement.mapper.OffreMapper;
import tn.esprit.approvisionnement.repository.FournisseurRepository;
import tn.esprit.approvisionnement.repository.OffreRepository;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class OffreS implements IOffre {
    private final OffreRepository or;
    private final FournisseurRepository fr;
    private final OffreMapper mapper;
    private final MedicineClient medicineClient;

    // ---------- médicaments ----------

    @Override
    public List<MedicamentChoix> chercherMedicaments(String nom) {
        List<MedicineInfo> liste = (nom == null || nom.isBlank())
                ? appeler(medicineClient::findAll)
                : appeler(() -> medicineClient.search(nom.trim()));
        return liste.stream().filter(this::estActif).map(this::choix).toList();
    }

    @Override
    public MedicamentChoix ajouterMedicament(NouveauMedicamentDto n, Long userId) {
        fournisseurValide(userId);

        boolean existe = appeler(() -> medicineClient.search(n.getNom().trim())).stream()
                .anyMatch(m -> memeTexte(m.name(), n.getNom())
                        && memeTexte(m.dosage(), n.getDosage())
                        && memeTexte(m.form(), n.getForme()));
        if (existe)
            throw new ConflictException("Ce médicament existe déjà : choisissez-le dans la liste");

        MedicineCreation creation = new MedicineCreation(
                n.getNom().trim(), n.getIdentifiantNational(), n.getPrincipeActif(),
                n.getDosage().trim(), n.getForme().trim(), n.getLaboratoire(),
                n.getCategorie(), n.isOrdonnanceObligatoire(), n.getDescription());
        return choix(appeler(() -> medicineClient.create(creation)));
    }

    // ---------- gestion des offres ----------

    @Override
    public OffreDto addoffre(OffreDto dto, Long userId) {
        Fournisseur f = fournisseurValide(userId);
        verifierMedicament(dto.getMedicamentId());

        Offre o = mapper.toEntity(dto);
        o.setFournisseur(f);
        return toDto(or.save(o));
    }

    @Override
    public OffreDto updateoffre(Long id, OffreModificationDto dto, Long userId) {
        Offre o = monOffre(id, userId);
        if (o.getStatut() == StatutOffre.RETIREE || o.getStatut() == StatutOffre.EXPIREE)
            throw new ConflictException("Offre " + o.getStatut() + " : modification impossible");

        mapper.updateEntity(dto, o);
        if (o.getStatut() == StatutOffre.EPUISEE) o.setStatut(StatutOffre.ACTIVE);
        return toDto(or.save(o));
    }

    @Override
    public OffreDto changerstatut(Long id, StatutOffre statut, Long userId) {
        Offre o = monOffre(id, userId);
        if (statut != StatutOffre.ACTIVE && statut != StatutOffre.RETIREE)
            throw new IllegalArgumentException("Statuts autorisés : ACTIVE ou RETIREE");
        if (o.getStatut() == StatutOffre.EPUISEE || o.getStatut() == StatutOffre.EXPIREE)
            throw new ConflictException("Offre " + o.getStatut() + " : changement impossible");
        o.setStatut(statut);
        return toDto(or.save(o));
    }

    @Override
    public void deleteoffre(Long id, Long userId) {
        Offre o = monOffre(id, userId);
        if (o.getStatut() == StatutOffre.EPUISEE)
            throw new ConflictException("Offre épuisée : suppression impossible");
        or.delete(o);
    }

    // ---------- consultation et recherche ----------

    @Override
    public List<OffreDto> show() {
        return toDtos(or.findDisponibles());
    }

    @Override
    public OffreDto getoffrebyid(Long id) {
        return toDto(findOrThrow(id));
    }

    @Override
    public List<OffreDto> offresdufournisseur(Long fournisseurId) {
        if (!fr.existsById(fournisseurId))
            throw new NotFoundException("Fournisseur introuvable : " + fournisseurId);
        return toDtos(or.findByFournisseurId(fournisseurId));
    }

    @Override
    public List<OffreDto> mesoffres(Long userId) {
        return offresdufournisseur(fournisseurConnecte(userId).getId());
    }

    @Override
    public List<OffreDto> searchByMedicament(String nom) {
        List<Long> ids = appeler(() -> medicineClient.search(nom.trim()))
                .stream().map(MedicineInfo::id).toList();
        return ids.isEmpty() ? List.of() : toDtos(or.searchByMedicaments(ids));
    }

    @Override
    public List<OffreDto> searchByFournisseur(String nom) {
        return toDtos(or.searchByFournisseur(nom.trim()));
    }

    @Override
    public List<OffreDto> searchByType(TypeFournisseur type) {
        return toDtos(or.searchByType(type));
    }

    @Override
    public List<OffreDto> searchByGouvernorat(String gouvernorat) {
        return toDtos(or.searchByGouvernorat(gouvernorat.trim()));
    }

    // ---------- outils ----------

    private OffreDto toDto(Offre o) {
        return toDtos(List.of(o)).get(0);
    }

    private List<OffreDto> toDtos(List<Offre> offres) {
        if (offres.isEmpty()) return List.of();
        Map<Long, MedicineInfo> medicaments = appeler(medicineClient::findAll).stream()
                .collect(Collectors.toMap(MedicineInfo::id, Function.identity()));
        return offres.stream().map(o -> {
            OffreDto dto = mapper.toDto(o);
            MedicineInfo m = medicaments.get(o.getMedicamentId());
            if (m != null) {
                dto.setMedicamentNom(m.name());
                dto.setDosage(m.dosage());
                dto.setForme(m.form());
            }
            return dto;
        }).toList();
    }

    private void verifierMedicament(Long id) {
        MedicineInfo m = appeler(() -> medicineClient.findById(id));
        if (!estActif(m))
            throw new ConflictException("Médicament non actif");
    }

    private <T> T appeler(Supplier<T> appel) {
        try {
            return appel.get();
        } catch (FeignException.NotFound e) {
            throw new NotFoundException("Médicament introuvable");
        } catch (FeignException.Conflict e) {
            throw new ConflictException("Ce médicament existe déjà");
        } catch (FeignException e) {
            log.warn("Erreur Feign {} du service médicament", e.status(), e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Service médicament indisponible", e);
        }
    }

    private boolean estActif(MedicineInfo m) {
        return m.status() == null || "ACTIVE".equals(m.status());
    }

    private MedicamentChoix choix(MedicineInfo m) {
        return new MedicamentChoix(m.id(), m.name(), m.dosage(), m.form());
    }

    private boolean memeTexte(String existant, String saisi) {
        return existant != null && existant.equalsIgnoreCase(saisi.trim());
    }

    private Offre findOrThrow(Long id) {
        return or.findById(id)
                .orElseThrow(() -> new NotFoundException("Offre introuvable : " + id));
    }

    private Fournisseur fournisseurConnecte(Long userId) {
        return fr.findByUserId(userId)
                .orElseThrow(() -> new NotFoundException("Aucun profil fournisseur"));
    }

    private Fournisseur fournisseurValide(Long userId) {
        Fournisseur f = fournisseurConnecte(userId);
        if (!f.estAgree())
            throw new ForbiddenException("Fournisseur non validé");
        return f;
    }

    private Offre monOffre(Long id, Long userId) {
        Offre o = findOrThrow(id);
        if (!o.getFournisseur().getId().equals(fournisseurConnecte(userId).getId()))
            throw new ForbiddenException("Cette offre ne vous appartient pas");
        return o;
    }
}