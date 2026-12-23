package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.entity.Pharmacie;
import com.medlinks.pharmacyservice.entity.TypePharmacie;
import com.medlinks.pharmacyservice.service.HorairesConfig.Horaires;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Service
@RequiredArgsConstructor
public class GardeService {
    private final Clock horloge;
    private final Horaires horaires;

    // règle « de garde maintenant » : calculée à la lecture, jamais stockée
    public boolean estDeGarde(Pharmacie p) { return estDeGarde(p, LocalDateTime.now(horloge)); }

    private boolean estDeGarde(Pharmacie p, LocalDateTime quand) {
        if (p.getTypePharmacie() != TypePharmacie.JOUR || !p.isGardeActive()) return false;
        if (!horaires.expirationAuto()) return true;
        return p.getGardeExpireLe() != null && quand.isBefore(p.getGardeExpireLe());
    }

    public void changerGarde(Pharmacie p, boolean active) {
        if (p.getTypePharmacie() == TypePharmacie.NUIT)
            throw new IllegalArgumentException("Une pharmacie de nuit n'a pas de garde à activer");
        p.setGardeActive(active);
        p.setGardeExpireLe(active && horaires.expirationAuto() ? prochaineFinDeJour() : null);
    }

    public void changerType(Pharmacie p, TypePharmacie type) {
        if (p.getTypePharmacie() == type) return;
        p.setTypePharmacie(type);
        p.setGardeActive(false);
        p.setGardeExpireLe(null);
    }

    public LocalTime ouverture(Pharmacie p) {
        if (p.getHeureOuverture() != null) return p.getHeureOuverture();
        return p.getTypePharmacie() == TypePharmacie.NUIT ? horaires.finJour() : horaires.debutJour();
    }

    public LocalTime fermeture(Pharmacie p) {
        if (p.getHeureFermeture() != null) return p.getHeureFermeture();
        return p.getTypePharmacie() == TypePharmacie.NUIT ? horaires.debutJour() : horaires.finJour();
    }

    // calculée à la lecture, comme la garde
    public boolean estOuverte(Pharmacie p) { return estOuverte(p, LocalDateTime.now(horloge)); }

    // moment où la pharmacie aura été ouverte pendant toute la durée : les heures de fermeture ne comptent pas
    public LocalDateTime echeance(Pharmacie p, Duration duree) {
        if (duree.compareTo(Duration.ofMinutes(1)) < 0 || duree.compareTo(Duration.ofHours(24)) > 0)
            throw new IllegalArgumentException("La durée doit être comprise entre 1 minute et 24 heures");
        LocalDateTime t = LocalDateTime.now(horloge);
        LocalDateTime limite = t.plusMonths(1);
        for (long reste = duree.toMinutes(); reste > 0 && t.isBefore(limite); t = t.plusMinutes(1))
            if (estOuverte(p, t)) reste--;
        return t;
    }

    private boolean estOuverte(Pharmacie p, LocalDateTime quand) {
        LocalTime h = quand.toLocalTime();
        // la garde l'emporte sur le jour de repos et les horaires réduits
        if (estDeGarde(p, quand) && entre(h, horaires.debutJour(), horaires.finJour())) return true;
        LocalTime debut = ouverture(p);
        LocalTime fin = fermeture(p);
        // après minuit, le service a commencé la veille ; heures égales : ouverte 24 h sur 24
        boolean commenceeLaVeille = !debut.isBefore(fin) && h.isBefore(fin);
        LocalDateTime service = commenceeLaVeille ? quand.minusDays(1) : quand;
        return (commenceeLaVeille || (debut.isBefore(fin) ? entre(h, debut, fin) : !h.isBefore(debut)))
                && service.getDayOfWeek() != p.getJourRepos();
    }

    private boolean entre(LocalTime h, LocalTime debut, LocalTime fin) { return !h.isBefore(debut) && h.isBefore(fin); }

    public String libelle(Pharmacie p) {
        String debut = heure(horaires.debutJour());
        String fin = heure(horaires.finJour());
        if (p.getTypePharmacie() == TypePharmacie.NUIT) return "Pharmacie de nuit, " + heure(ouverture(p)) + " à " + heure(fermeture(p));
        return estDeGarde(p) ? "Pharmacie de garde, " + debut + " à " + fin : "";
    }

    private LocalDateTime prochaineFinDeJour() {
        LocalDateTime maintenant = LocalDateTime.now(horloge);
        LocalDateTime fin = maintenant.toLocalDate().atTime(horaires.finJour());
        return maintenant.isBefore(fin) ? fin : fin.plusDays(1);
    }

    private String heure(LocalTime t) {
        return t.getHour() + "h" + (t.getMinute() == 0 ? "" : String.format("%02d", t.getMinute()));
    }
}
