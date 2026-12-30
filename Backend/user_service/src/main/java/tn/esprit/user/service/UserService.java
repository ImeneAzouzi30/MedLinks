package tn.esprit.user.service;

import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.user.client.ReservationClient;
import tn.esprit.user.entity.Role;
import tn.esprit.user.entity.User;
import tn.esprit.user.repository.UserRepository;

import java.util.List;
import java.util.Set;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    // L'inscription est publique : les autres rôles se donnent par un administrateur (changerRole)
    private static final Set<Role> ROLES_INSCRIPTION = Set.of(Role.PATIENT, Role.PHARMACIEN, Role.FOURNISSEUR);

    private final UserRepository userRepository;
    private final KeycloakService keycloak;
    private final ReservationClient reservations;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository, KeycloakService keycloak,
                       ReservationClient reservations) {
        this.userRepository = userRepository;
        this.keycloak = keycloak;
        this.reservations = reservations;
    }

    public User ajouterUser(User user) {
        // Sans rôle, le compte devient PATIENT.
        if (user.getRole() == null) {
            user.setRole(Role.PATIENT);
        }
        if (!ROLES_INSCRIPTION.contains(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Ce rôle ne peut pas être choisi à l'inscription");
        }
        if (user.getMotDePasse() == null || user.getMotDePasse().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choisissez un mot de passe");
        }
        refuserEmailDejaPris(user.getEmail(), null);
        user.setId(null);

        String motDePasseClair = user.getMotDePasse();

        String id = keycloak.creer(user);
        try {
            keycloak.changerMotDePasse(id, motDePasseClair);
            keycloak.donnerRole(id, user.getRole().name());
            user.setKeycloakId(id);
            user.setMotDePasse(passwordEncoder.encode(motDePasseClair));
            return userRepository.save(user);
        } catch (RuntimeException e) {
            keycloak.supprimer(id);
            throw e;
        }
    }

    private void refuserEmailDejaPris(String email, Long moi) {
        userRepository.findByEmailIgnoreCase(email).filter(autre -> !autre.getId().equals(moi)).ifPresent(autre -> {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette adresse e-mail est déjà associée à un compte");
        });
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }

    /** Le compte MedLinks de la personne connectée, retrouvé avec l'identifiant de son jeton. */
    public User getUserConnecte(String keycloakId) {
        return userRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }

    public User update(User user) {
        User existing = getUserById(user.getId());
        refuserEmailDejaPris(user.getEmail(), user.getId());
        existing.setEmail(user.getEmail());
        existing.setNom(user.getNom());
        existing.setPrenom(user.getPrenom());
        existing.setTelephone(user.getTelephone());

        String nouveau = user.getMotDePasse();
        boolean changerMdp = nouveau != null && !nouveau.isBlank();
        if (changerMdp) {
            existing.setMotDePasse(passwordEncoder.encode(nouveau));
        }

        if (existing.getKeycloakId() != null) {
            keycloak.modifier(existing.getKeycloakId(), existing);
            if (changerMdp) {
                keycloak.changerMotDePasse(existing.getKeycloakId(), nouveau);
            }
        }
        return userRepository.save(existing);
    }

    public User changerRole(Long id, Role role) {
        User user = getUserById(id);
        if (user.getRole() == role) return user;
        if (user.getKeycloakId() != null) {
            keycloak.changerRole(user.getKeycloakId(), user.getRole(), role);
        }
        user.setRole(role);
        return userRepository.save(user);
    }

    public void delete(Long id) {
        User user = getUserById(id);
        verifierAucuneReservationEnCours(id);

        if (user.getKeycloakId() != null) {
            keycloak.supprimer(user.getKeycloakId());
        }
        userRepository.delete(user);
    }

    // Demande à reservation-service avant de supprimer un compte
    private void verifierAucuneReservationEnCours(Long id) {
        long enCours;
        try {
            log.info(">>> user -> reservation-service : réservations du patient {} ?", id);
            enCours = reservations.reservationsDe(id).stream()
                    .filter(r -> Set.of("EN_ATTENTE", "CONFIRMEE").contains(r.statut()))
                    .count();
            log.info("<<< réponse : {} réservation(s) en cours", enCours);
        } catch (FeignException e) {
            log.error("Appel à reservation-service échoué (code {})", e.status(), e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Impossible de vérifier les réservations, réessayez plus tard");
        }
        if (enCours > 0) {
            log.warn("Suppression REFUSÉE pour le patient {}", id);
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ce patient a des réservations en cours");
        }
        log.info("Suppression AUTORISÉE pour le patient {}", id);
    }
}