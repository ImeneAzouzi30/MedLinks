package org.example.medicineservice.service;

import org.example.medicineservice.dto.AlternativeRequest;
import org.example.medicineservice.dto.AlternativeResponse;
import org.example.medicineservice.dto.MedicineRequest;
import org.example.medicineservice.dto.MedicineResponse;
import org.example.medicineservice.entity.Medicine;
import org.example.medicineservice.entity.MedicineStatus;
import org.example.medicineservice.entity.MedicineAlternative;

import org.example.medicineservice.event.MedicineEventPublisher;
import org.example.medicineservice.exception.BadRequestException;
import org.example.medicineservice.exception.ConflictException;
import org.example.medicineservice.exception.ResourceNotFoundException;
import org.example.medicineservice.mapper.MedicineMapper;
import org.example.medicineservice.repository.MedicineAlternativeRepository;
import org.example.medicineservice.repository.MedicineRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Base64;
import java.util.List;

@Service
@Transactional
public class MedicineService {

    private final MedicineRepository medicineRepository;
    private final MedicineAlternativeRepository alternativeRepository;
    private final MedicineEventPublisher eventPublisher;

    public MedicineService(MedicineRepository medicineRepository,
                           MedicineAlternativeRepository alternativeRepository,
                           MedicineEventPublisher eventPublisher) {
        this.medicineRepository = medicineRepository;
        this.alternativeRepository = alternativeRepository;
        this.eventPublisher = eventPublisher;
    }

    // ------------------------------------------------------------------ Medicine

    @Transactional(readOnly = true)
    public List<MedicineResponse> findAll() {
        return medicineRepository.findAll().stream().map(MedicineMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public MedicineResponse findById(Long id) {
        return MedicineMapper.toResponse(getMedicine(id));
    }

    public record Photo(String type, byte[] contenu) {
    }

    @Transactional(readOnly = true)
    public Photo photo(Long id) {
        String image = getMedicine(id).getImageUrl();
        int virgule = image == null ? -1 : image.indexOf(";base64,");
        if (virgule < 0 || !image.startsWith("data:image/")) {
            throw new ResourceNotFoundException("Ce médicament n'a pas de photo");
        }
        return new Photo(image.substring(5, virgule), Base64.getDecoder().decode(image.substring(virgule + 8)));
    }

    @Transactional(readOnly = true)
    public List<MedicineResponse> search(String name, String activeIngredient) {
        List<Medicine> result;
        if (name != null && !name.isBlank()) {
            result = medicineRepository.findByNameContainingIgnoreCase(name.trim());
        } else if (activeIngredient != null && !activeIngredient.isBlank()) {
            result = medicineRepository.findByActiveIngredientIgnoreCase(activeIngredient.trim());
        } else {
            throw new BadRequestException("Indiquez un nom ou un principe actif");
        }
        return result.stream().map(MedicineMapper::toResponse).toList();
    }

    public MedicineResponse create(MedicineRequest request) {
        if (hasText(request.nationalId())
                && medicineRepository.existsByNationalIdIgnoreCase(request.nationalId().trim())) {
            throw new ConflictException("Identifiant AMM déjà utilisé : " + request.nationalId());
        }
        if (medicineRepository.existsByNameIgnoreCaseAndDosageIgnoreCaseAndFormIgnoreCase(
                request.name().trim(), request.dosage().trim(), request.form().trim())) {
            throw new ConflictException("Ce médicament existe déjà : " + request.name() + " "
                    + request.dosage() + " (" + request.form() + ")");
        }
        Medicine saved = medicineRepository.save(MedicineMapper.toEntity(request));
        eventPublisher.created(saved);
        return MedicineMapper.toResponse(saved);
    }

    public MedicineResponse update(Long id, MedicineRequest request) {
        Medicine medicine = getMedicine(id);
        if (hasText(request.nationalId())
                && medicineRepository.existsByNationalIdIgnoreCaseAndIdNot(request.nationalId().trim(), id)) {
            throw new ConflictException("Identifiant AMM déjà utilisé : " + request.nationalId());
        }
        if (medicineRepository.existsByNameIgnoreCaseAndDosageIgnoreCaseAndFormIgnoreCaseAndIdNot(
                request.name().trim(), request.dosage().trim(), request.form().trim(), id)) {
            throw new ConflictException("Ce médicament existe déjà : " + request.name() + " "
                    + request.dosage() + " (" + request.form() + ")");
        }
        MedicineMapper.updateEntity(medicine, request);
        Medicine saved = medicineRepository.saveAndFlush(medicine);
        eventPublisher.updated(saved);
        return MedicineMapper.toResponse(saved);
    }

    public void delete(Long id) {
        Medicine medicine = getMedicine(id);
        // retire ce médicament des listes de substituts des autres médicaments
        alternativeRepository.deleteByAlternativeId(id);
        alternativeRepository.flush();
        // cascade : supprime aussi ses propres substituts
        medicineRepository.delete(medicine);
        eventPublisher.deleted(medicine);
    }

    /** Retrait du marché : le médicament reste au catalogue avec le statut DISCONTINUED. */
    public MedicineResponse retirer(Long id, String motif) {
        Medicine medicine = getMedicine(id);
        if (medicine.getStatus() == MedicineStatus.DISCONTINUED) {
            throw new ConflictException("Ce médicament est déjà retiré");
        }
        medicine.setStatus(MedicineStatus.DISCONTINUED);
        Medicine saved = medicineRepository.saveAndFlush(medicine);
        eventPublisher.withdrawn(saved, motif.trim());
        return MedicineMapper.toResponse(saved);
    }

    // -------------------------------------------------------------- Alternatives

    @Transactional(readOnly = true)
    public List<AlternativeResponse> getAlternatives(Long medicineId) {
        getMedicine(medicineId);
        return alternativeRepository.findByMedicineId(medicineId).stream()
                .map(MedicineMapper::toResponse).toList();
    }

    public AlternativeResponse addAlternative(Long medicineId, AlternativeRequest request) {
        if (medicineId.equals(request.alternativeId())) {
            throw new BadRequestException("Un médicament ne peut pas être son propre substitut");
        }
        Medicine medicine = getMedicine(medicineId);
        Medicine alternative = getMedicine(request.alternativeId());

        if (alternativeRepository.existsByMedicineIdAndAlternativeId(medicineId, request.alternativeId())) {
            throw new ConflictException("Ce substitut est déjà enregistré");
        }
        MedicineAlternative saved = alternativeRepository.save(
                new MedicineAlternative(medicine, alternative, request.reason()));
        return MedicineMapper.toResponse(saved);
    }

    /** alternativeId = id du médicament de substitution à retirer de la liste. */
    public void removeAlternative(Long medicineId, Long alternativeId) {
        getMedicine(medicineId);
        MedicineAlternative link = alternativeRepository.findByMedicineIdAndAlternativeId(medicineId, alternativeId)
                .orElseThrow(() -> new ResourceNotFoundException("Ce médicament ne fait pas partie des substituts"));
        alternativeRepository.delete(link);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private Medicine getMedicine(Long id) {
        return medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Médicament introuvable : " + id));
    }
}
