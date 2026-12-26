package tn.esprit.user.repository;

import tn.esprit.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByEmail(String email);
    Optional<User> findByEmail(String email);
    java.util.Optional<tn.esprit.user.entity.User> findByEmailIgnoreCase(String email);
}