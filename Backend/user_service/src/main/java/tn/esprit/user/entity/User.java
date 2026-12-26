package tn.esprit.user.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Lien avec le compte Keycloak
    @Column(unique = true)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String keycloakId;

    @Column(unique = true, nullable = false)
    private String email;

    // Enregistré crypté (BCrypt) dans la base
    private String motDePasse;

    private String prenom;
    private String nom;
    private String telephone;

    @Enumerated(EnumType.STRING)
    private Role role;

    public Long getId() { return id; }
    public String getKeycloakId() { return keycloakId; }
    public String getEmail() { return email; }
    public String getMotDePasse() { return motDePasse; }
    public String getPrenom() { return prenom; }
    public String getNom() { return nom; }
    public String getTelephone() { return telephone; }
    public Role getRole() { return role; }

    public void setId(Long id) { this.id = id; }
    public void setKeycloakId(String keycloakId) { this.keycloakId = keycloakId; }
    public void setEmail(String email) { this.email = email; }
    public void setMotDePasse(String motDePasse) { this.motDePasse = motDePasse; }
    public void setPrenom(String prenom) { this.prenom = prenom; }
    public void setNom(String nom) { this.nom = nom; }
    public void setTelephone(String telephone) { this.telephone = telephone; }
    public void setRole(Role role) { this.role = role; }
}