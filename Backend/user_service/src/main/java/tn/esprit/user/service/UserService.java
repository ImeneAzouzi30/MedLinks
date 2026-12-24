package tn.esprit.user.service;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import tn.esprit.user.entity.Role;
import tn.esprit.user.entity.User;
import tn.esprit.user.repository.UserRepository;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final KeycloakService keycloak;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository, KeycloakService keycloak) {
        this.userRepository = userRepository;
        this.keycloak = keycloak;
    }

    public User ajouterUser(User user) {
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Cet email est déjà utilisé");
        }
        user.setId(null);

        // Le rôle choisi est respecté. Sans rôle, le compte devient PATIENT.
        if (user.getRole() == null) {
            user.setRole(Role.PATIENT);
        }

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

    public void delete(Long id) {
        User user = getUserById(id);
        if (user.getKeycloakId() != null) {
            keycloak.supprimer(user.getKeycloakId());
        }
        userRepository.delete(user);
    }
}