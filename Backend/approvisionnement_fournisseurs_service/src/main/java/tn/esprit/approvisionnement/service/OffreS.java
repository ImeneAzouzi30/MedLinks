package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.config.RabbitMQConfig;
import tn.esprit.approvisionnement.producer.OffreProducer;
import feign.FeignException;
import feign.codec.DecodeException;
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

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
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
    private final OffreProducer producer;

    // ---------- médicaments ----------

    // noms proposés dans la liste déroulante
    @Override
    public List<MedicamentChoix> chercherMedicaments(String nom) {
        List<MedicineInfo> tous = appeler(medicineClient::findAll);
        Map<Long, String> noms = noms(tous);
        return tous.stream()
                .filter(this::estActif)
                .map(m -> noms.get(m.id()))
                .filter(n -> contient(n, nom))
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .map(MedicamentChoix::new)
                .toList();
    }

    @Override
    public MedicamentChoix ajouterMedicament(NouveauMedicamentDto n, String userId) {
        fournisseurValide(userId);

        boolean existe = appeler(medicineClient::findAll).stream()
                .anyMatch(m -> memeTexte(m.name(), n.getNom())
                        && memeTexte(m.dosage(), n.getDosage())
                        && memeTexte(m.form(), n.getForme()));
        if (existe)
            throw new ConflictException("Ce médicament existe déjà : choisissez-le dans la liste");

        MedicineCreation creation = new MedicineCreation(
                n.getNom().trim(), n.getIdentifiantNational(), n.getPrincipeActif(),
                n.getDosage().trim(), n.getForme().trim(), n.getLaboratoire(),
                n.getCategorie(), n.isOrdonnanceObligatoire(), n.getDescription());
        MedicineInfo cree = appeler(() -> medicineClient.create(creation));
        // renvoie le nom exact à utiliser ensuite pour créer l'offre
        return new MedicamentChoix(noms(appeler(medicineClient::findAll)).get(cree.id()));
    }

    // ---------- gestion par le fournisseur connecté ----------

    @Override
    public OffreDto addoffre(OffreDto dto, String userId) {
        Fournisseur f = fournisseurValide(userId);
        Long medicamentId = trouverMedicament(dto.getMedicamentNom());

        Offre o = mapper.toEntity(dto);
        o.setFournisseur(f);
        o.setMedicamentId(medicamentId);
        Offre enregistree = or.save(o);
        OffreDto resultat = toDto(enregistree);
        // communication asynchrone : événement OffrePubliee
        producer.publierApresCommit(RabbitMQConfig.OFFRE_PUBLIEE, new OffreEvent(
                "PUBLIEE-" + enregistree.getId(), "OffrePubliee", enregistree.getId(), resultat.getMedicamentNom(),
                f.getUserId(), f.getNom(), f.getType().name()));
        return resultat;
    }

    @Override
    public OffreDto updateoffre(Long id, OffreModificationDto dto, String userId) {
        Offre o = monOffre(id, userId);
        if (o.getStatut() == StatutOffre.RETIREE || o.getStatut() == StatutOffre.EXPIREE)
            throw new ConflictException("Offre " + o.getStatut() + " : modification impossible");

        mapper.updateEntity(dto, o);
        if (o.getStatut() == StatutOffre.EPUISEE) o.setStatut(StatutOffre.ACTIVE);
        return toDto(or.save(o));
    }

    @Override
    public OffreDto changerstatut(Long id, StatutOffre statut, String userId) {
        Offre o = monOffre(id, userId);
        if (statut != StatutOffre.ACTIVE && statut != StatutOffre.RETIREE)
            throw new IllegalArgumentException("Statuts autorisés : ACTIVE ou RETIREE");
        if (o.getStatut() == StatutOffre.EPUISEE || o.getStatut() == StatutOffre.EXPIREE)
            throw new ConflictException("Offre " + o.getStatut() + " : changement impossible");
        o.setStatut(statut);
        return toDto(or.save(o));
    }

    @Override
    public void deleteoffre(Long id, String userId) {
        Offre o = monOffre(id, userId);
        if (o.getStatut() == StatutOffre.EPUISEE)
            throw new ConflictException("Offre épuisée : suppression impossible");
        or.delete(o);
    }

    @Override
    public List<OffreDto> mesoffres(String userId) {
        return toDtos(or.findByFournisseurId(fournisseurConnecte(userId).getId()));
    }

    // ---------- consultation et recherche ----------

    @Override
    public List<OffreDto> show(boolean tout) {
        return toDtos(or.findVisibles(tout));
    }

    @Override
    public OffreDto getoffrebyid(Long id, boolean tout) {
        Offre o = findOrThrow(id);
        if (!tout && !o.estDisponible())
            throw new NotFoundException("Offre introuvable : " + id);
        return toDto(o);
    }

    @Override
    public List<OffreDto> searchByMedicament(String nom, boolean tout) {
        List<MedicineInfo> tous = appeler(medicineClient::findAll);
        Map<Long, String> noms = noms(tous);
        List<Long> ids = tous.stream()
                .map(MedicineInfo::id)
                .filter(id -> contient(noms.get(id), nom))
                .toList();
        return ids.isEmpty() ? List.of() : toDtos(or.searchByMedicaments(ids, tout));
    }

    @Override
    public List<OffreDto> searchByFournisseur(String nom, boolean tout) {
        return toDtos(or.searchByFournisseur(nom.trim(), tout));
    }

    @Override
    public List<OffreDto> searchByType(TypeFournisseur type, boolean tout) {
        return toDtos(or.searchByType(type, tout));
    }

    @Override
    public List<OffreDto> searchByGouvernorat(String gouvernorat, boolean tout) {
        return toDtos(or.searchByGouvernorat(gouvernorat.trim(), tout));
    }

    // ---------- outils ----------

    private OffreDto toDto(Offre o) {
        return toDtos(List.of(o)).get(0);
    }

    private List<OffreDto> toDtos(List<Offre> offres) {
        if (offres.isEmpty()) return List.of();
        Map<Long, String> noms = noms(appeler(medicineClient::findAll));
        return offres.stream().map(o -> {
            OffreDto dto = mapper.toDto(o);
            dto.setMedicamentNom(noms.get(o.getMedicamentId()));
            // date dépassée : l'offre est affichée comme expirée
            if (o.getStatut() == StatutOffre.ACTIVE && !o.getDateExpiration().isAfter(LocalDate.now()))
                dto.setStatut(StatutOffre.EXPIREE);
            return dto;
        }).toList();
    }

    // Nom affiché de chaque médicament. Si plusieurs ont le même nom,
    // on ajoute le dosage et la forme pour pouvoir les distinguer.
    private Map<Long, String> noms(List<MedicineInfo> medicaments) {
        Map<String, Long> occurrences = medicaments.stream()
                .collect(Collectors.groupingBy(m -> m.name().toLowerCase(), Collectors.counting()));
        return medicaments.stream().collect(Collectors.toMap(MedicineInfo::id,
                m -> occurrences.get(m.name().toLowerCase()) == 1
                        ? m.name()
                        : m.name() + " " + m.dosage() + " (" + m.form() + ")"));
    }

    // l'utilisateur donne un nom : l'identifiant reste interne au serveur
    private Long trouverMedicament(String nom) {
        List<MedicineInfo> tous = appeler(medicineClient::findAll);
        Map<Long, String> noms = noms(tous);
        return tous.stream()
                .filter(this::estActif)
                .map(MedicineInfo::id)
                .filter(id -> noms.get(id).equalsIgnoreCase(nom.trim()))
                .findFirst()
                .orElseThrow(() -> new NotFoundException(
                        "Choisissez un nom de la liste des médicaments, ou ajoutez ce médicament"));
    }

    private boolean contient(String texte, String recherche) {
        return recherche == null || recherche.isBlank()
                || texte.toLowerCase().contains(recherche.trim().toLowerCase());
    }

    private <T> T appeler(Supplier<T> appel) {
        try {
            return appel.get();
        } catch (FeignException.NotFound e) {
            throw new NotFoundException("Médicament introuvable");
        } catch (FeignException.Unauthorized | FeignException.Forbidden e) {
            throw new ForbiddenException("Le service médicament refuse cette action pour votre rôle");
        } catch (FeignException.Conflict e) {
            throw new ConflictException("Ce médicament existe déjà");
        } catch (DecodeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Réponse illisible du service médicament", e);
        } catch (FeignException e) {
            log.warn("Erreur Feign {} du service médicament", e.status(), e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Service médicament indisponible", e);
        }
    }

    private boolean estActif(MedicineInfo m) {
        return m.status() == null || "ACTIVE".equals(m.status());
    }

    private boolean memeTexte(String existant, String saisi) {
        return existant != null && existant.equalsIgnoreCase(saisi.trim());
    }

    private Offre findOrThrow(Long id) {
        return or.findById(id)
                .orElseThrow(() -> new NotFoundException("Offre introuvable : " + id));
    }

    private Fournisseur fournisseurConnecte(String userId) {
        return fr.findByUserId(userId)
                .orElseThrow(() -> new NotFoundException("Aucun profil fournisseur"));
    }

    private Fournisseur fournisseurValide(String userId) {
        Fournisseur f = fournisseurConnecte(userId);
        if (!f.estAgree())
            throw new ForbiddenException("Fournisseur non validé");
        return f;
    }

    private Offre monOffre(Long id, String userId) {
        Offre o = findOrThrow(id);
        if (!o.getFournisseur().getId().equals(fournisseurConnecte(userId).getId()))
            throw new ForbiddenException("Cette offre ne vous appartient pas");
        return o;
    }
}