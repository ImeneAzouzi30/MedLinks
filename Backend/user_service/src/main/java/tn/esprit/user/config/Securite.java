package tn.esprit.user.config;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import tn.esprit.user.repository.UserRepository;

@Component("securite")
public class Securite {

    private final UserRepository userRepository;

    public Securite(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public boolean estMoi(Long id, Authentication auth) {
        if (id == null || auth == null) return false;
        return userRepository.findById(id)
                .map(u -> u.getKeycloakId() != null && u.getKeycloakId().equals(auth.getName()))
                .orElse(false);
    }
}