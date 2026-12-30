package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import java.util.List;

/**
 * Un client agit sur ses réservations, un pharmacien sur celles de sa pharmacie, l'administrateur sur toutes.
 * Une réservation absente n'est pas refusée ici : le service répond « introuvable ».
 */
@Component
@RequiredArgsConstructor
public class AccesReservation {
    private final ReservationRepository reservations;
    private final NotificationRepository notifications;
    private final PharmacieClient pharmacies;
    private final CompteClient comptes;

    /** Numéro du compte connecté, lu avec son jeton. */
    public Long moi() {
        if (qui() instanceof JwtAuthenticationToken j) return comptes.moi(j.getToken());
        throw new AccessDeniedException("Connectez-vous pour continuer");
    }

    public void client(Long userId) { exiger(estClient(userId)); }

    /** Sans client ni pharmacie, seul l'administrateur peut chercher par code. */
    public void recherche(Long userId, Long pharmacieId, String code) {
        if (userId != null) exiger(estClient(userId));
        else if (pharmacieId != null) exiger(estPharmacie(pharmacieId));
        else exiger(code == null || a("ADMIN"));
    }

    public void administrateur() { exiger(a("ADMIN")); }

    public void fournisseur() { exiger(a("FOURNISSEUR")); }

    public void lecture(Long id) {
        reservations.findById(id).ifPresent(r -> exiger(estClient(r.getUserId()) || estPharmacie(r.getPharmacieId())));
    }

    /** Le client de la réservation, sa pharmacie ou l'administrateur. */
    public boolean peutVoir(Reservation r) { return estClient(r.getUserId()) || estPharmacie(r.getPharmacieId()); }

    public void clientDe(Long id) { reservations.findById(id).ifPresent(r -> exiger(estClient(r.getUserId()))); }

    public void clientDeToutes(List<Long> ids) {
        reservations.findAllById(ids).stream().map(Reservation::getUserId).distinct().forEach(this::client);
    }

    public void clientDuPanier(String panier) {
        premiere(panier).forEach(r -> exiger(estClient(r.getUserId())));
    }

    public void pharmacieDe(Long id) { reservations.findById(id).ifPresent(r -> exiger(estPharmacie(r.getPharmacieId()))); }

    public void pharmacieDuPanier(String panier) {
        premiere(panier).forEach(r -> exiger(estPharmacie(r.getPharmacieId())));
    }

    public void notification(Long id) {
        notifications.findById(id).ifPresent(n -> exiger(n.getDestinataire() == Destinataire.CLIENT
                ? estClient(n.getDestinataireId()) : estPharmacie(n.getDestinataireId())));
    }

    // un panier appartient à un seul client et à une seule pharmacie
    private List<Reservation> premiere(String panier) { return reservations.duPanier(panier).stream().limit(1).toList(); }

    private boolean estClient(Long userId) { return a("ADMIN") || estMoi(userId); }

    private boolean estPharmacie(Long id) {
        return a("ADMIN") || a("PHARMACIEN") && estMoi(pharmacies.proprietaire(id));
    }

    private boolean estMoi(Long compteId) {
        return qui() instanceof JwtAuthenticationToken j && comptes.estLeCompte(j.getToken(), compteId);
    }

    private boolean a(String role) {
        return qui() != null && qui().getAuthorities().stream().anyMatch(r -> ("ROLE_" + role).equals(r.getAuthority()));
    }

    private Authentication qui() { return SecurityContextHolder.getContext().getAuthentication(); }

    private void exiger(boolean permis) {
        if (!permis) throw new AccessDeniedException("Cette réservation ne vous appartient pas");
    }
}
