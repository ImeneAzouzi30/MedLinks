package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.exception.*;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/** Le médicament demande-t-il une ordonnance (Medicine_service), et celle du client existe-t-elle (prescription-service) ? */
@Component
@RequiredArgsConstructor
public class OrdonnanceClient {
    private final MedicineFeign medicaments;
    private final PrescriptionFeign ordonnances;

    public boolean requise(Long medicamentId) {
        String panne = "Le service des médicaments est indisponible, réessayez plus tard";
        try {
            MedicineFeign.Medicament m = medicaments.medicament(medicamentId);
            // sans réponse claire, on ne laisse pas passer
            if (m == null || m.prescriptionRequired() == null) throw new ServiceIndisponibleException(panne);
            return m.prescriptionRequired();
        } catch (FeignException.NotFound e) {
            throw new NotFoundException("Médicament introuvable : " + medicamentId);
        } catch (FeignException e) {
            throw new ServiceIndisponibleException(panne);
        }
    }

    /** Le service d'ordonnances n'ouvre une ordonnance de patient qu'à son titulaire. */
    public void verifier(String ordonnanceId, Long userId) {
        String jeton = SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken j
                ? "Bearer " + j.getToken().getTokenValue() : null;
        try {
            ordonnances.ordonnance(jeton, userId, "PATIENT", ordonnanceId);
        } catch (FeignException.NotFound | FeignException.Forbidden e) {
            // même réponse dans les deux cas : on ne dit pas qu'elle existe chez un autre client
            throw new NotFoundException("Ordonnance introuvable : joignez l'une des vôtres");
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("Le service des ordonnances est indisponible, réessayez plus tard");
        }
    }
}
