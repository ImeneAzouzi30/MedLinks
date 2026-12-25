package org.example.medicineservice.entity;

import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "medicine")
public class Medicine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    /** Identifiant national (ex. numéro d'AMM : AMM-67890). */
    @Column(name = "national_id", length = 50)
    private String nationalId;

    /** Principe actif (DCI). */
    @Column(name = "active_ingredient", nullable = false, length = 150)
    private String activeIngredient;

    @Column(nullable = false, length = 50)
    private String dosage;

    /** Forme galénique : comprimé, sirop, gélule... */
    @Column(nullable = false, length = 50)
    private String form;

    @Column(length = 100)
    private String laboratory;

    @Column(length = 100)
    private String category;

    @Column(name = "prescription_required", nullable = false)
    private boolean prescriptionRequired;

    @Column(length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MedicineStatus status = MedicineStatus.ACTIVE;

    /** Image du produit (data URL JPEG). */
    @Column(name = "image_url", columnDefinition = "MEDIUMTEXT")
    private String imageUrl;

    /** Substituts proposés pour ce médicament. */
    @OneToMany(mappedBy = "medicine", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<MedicineAlternative> alternatives = new ArrayList<>();

    public Medicine() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getNationalId() { return nationalId; }
    public void setNationalId(String nationalId) { this.nationalId = nationalId; }

    public String getActiveIngredient() { return activeIngredient; }
    public void setActiveIngredient(String activeIngredient) { this.activeIngredient = activeIngredient; }

    public String getDosage() { return dosage; }
    public void setDosage(String dosage) { this.dosage = dosage; }

    public String getForm() { return form; }
    public void setForm(String form) { this.form = form; }

    public String getLaboratory() { return laboratory; }
    public void setLaboratory(String laboratory) { this.laboratory = laboratory; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public boolean isPrescriptionRequired() { return prescriptionRequired; }
    public void setPrescriptionRequired(boolean prescriptionRequired) { this.prescriptionRequired = prescriptionRequired; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public MedicineStatus getStatus() { return status; }
    public void setStatus(MedicineStatus status) { this.status = status; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public List<MedicineAlternative> getAlternatives() { return alternatives; }
}