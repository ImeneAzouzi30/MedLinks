package tn.esprit.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import tn.esprit.user.entity.Role;

public class UserDto {
    private static final String NOM = "[\\p{L} '’.-]*";

    @Schema(example = "1")
    private Long id;

    @Schema(example = "patient@gmail.com")
    @NotBlank(message = "Écrivez votre adresse e-mail.")
    @Email(regexp = "[^\\s@]+@[^\\s@]+\\.[^\\s@]+", message = "Écrivez un e-mail complet, par exemple nom@exemple.tn.")
    private String email;

    // Reçu à l'inscription ou à la modification, jamais renvoyé
    @Schema(example = "Test1234")
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Pattern(regexp = "|.{8,}", message = "Il faut 8 caractères au moins.")
    private String motDePasse;

    @Schema(example = "Zeineb")
    @NotBlank(message = "Écrivez le prénom.")
    @Pattern(regexp = NOM, message = "Utilisez seulement des lettres.")
    private String prenom;

    @Schema(example = "Mrabet")
    @NotBlank(message = "Écrivez le nom.")
    @Pattern(regexp = NOM, message = "Utilisez seulement des lettres.")
    private String nom;

    @Schema(example = "22123456")
    @NotBlank(message = "Écrivez le téléphone.")
    @Pattern(regexp = "|(\\+216 ?)?\\d{2} ?\\d{3} ?\\d{3}", message = "Il faut 8 chiffres, par exemple 20 000 000.")
    private String telephone;

    @Schema(example = "PATIENT")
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