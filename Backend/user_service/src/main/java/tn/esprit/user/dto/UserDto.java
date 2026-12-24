package tn.esprit.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import tn.esprit.user.entity.Role;

public class UserDto {

    private Long id;
    private String email;
    // Reçu à l'inscription ou à la modification, jamais renvoyé
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String motDePasse;
    private String prenom;
    private String nom;
    private String telephone;
    private Role role;

    public UserDto() {
    }

    public UserDto(Long id, String email, String motDePasse, String prenom,
                   String nom, String telephone, Role role) {
        this.id = id;
        this.email = email;
        this.motDePasse = motDePasse;
        this.prenom = prenom;
        this.nom = nom;
        this.telephone = telephone;
        this.role = role;
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getMotDePasse() { return motDePasse; }
    public String getPrenom() { return prenom; }
    public String getNom() { return nom; }
    public String getTelephone() { return telephone; }
    public Role getRole() { return role; }

    public void setId(Long id) { this.id = id; }
    public void setEmail(String email) { this.email = email; }
    public void setMotDePasse(String motDePasse) { this.motDePasse = motDePasse; }
    public void setPrenom(String prenom) { this.prenom = prenom; }
    public void setNom(String nom) { this.nom = nom; }
    public void setTelephone(String telephone) { this.telephone = telephone; }
    public void setRole(Role role) { this.role = role; }
}