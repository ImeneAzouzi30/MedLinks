package tn.esprit.user.mapper;

import org.springframework.stereotype.Component;
import tn.esprit.user.dto.UserDto;
import tn.esprit.user.entity.User;

@Component
public class UserMapper {

    public UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getMotDePasse(),
                u.getPrenom(), u.getNom(), u.getTelephone(), u.getRole());
    }

    public User toEntity(UserDto d) {
        User u = new User();
        u.setId(d.getId());
        u.setEmail(d.getEmail());
        u.setMotDePasse(d.getMotDePasse());
        u.setPrenom(d.getPrenom());
        u.setNom(d.getNom());
        u.setTelephone(d.getTelephone());
        u.setRole(d.getRole());
        return u;
    }
}