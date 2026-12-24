package tn.esprit.user.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.user.entity.Role;
import tn.esprit.user.entity.User;
import tn.esprit.user.repository.UserRepository;

import java.util.List;
import java.util.Set;

@Service
public class UserService {

    // L'inscription est publique : les autres rôles se donnent par un administrateur (changerRole)
    private static final Set<Role> ROLES_INSCRIPTION = Set.of(Role.PATIENT, Role.PHARMACIEN, Role.FOURNISSEUR);

    private final UserRepository userRepository;
    private final KeycloakService keycloak;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository, KeycloakService keycloak) {
        this.userRepository = userRepository;
        this.keycloak = keycloak;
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
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Cet email est déjà utilisé");
        }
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

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
    }

    public User update(User user) {
        User existing = getUserById(user.getId());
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
        if (user.getKeycloakId() != null) {
            keycloak.supprimer(user.getKeycloakId());
        }
        userRepository.delete(user);
    }
}