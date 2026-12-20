package org.example.medicineservice.entity;

import jakarta.persistence.*;


@Entity
@Table(name = "medicine_alternative",
        uniqueConstraints = @UniqueConstraint(columnNames = {"medicine_id", "alternative_id"}))
public class MedicineAlternative {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Médicament d'origine. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "medicine_id", nullable = false)
    private Medicine medicine;

    /** Médicament de substitution. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "alternative_id", nullable = false)
    private Medicine alternative;

    /** Motif : même DCI, générique, équivalent thérapeutique... */
    @Column(length = 255)
    private String reason;

    public MedicineAlternative() {
    }

    public MedicineAlternative(Medicine medicine, Medicine alternative, String reason) {
        this.medicine = medicine;
        this.alternative = alternative;
        this.reason = reason;
    }

    public Long getId() { return id; }

    public Medicine getMedicine() { return medicine; }
    public void setMedicine(Medicine medicine) { this.medicine = medicine; }

    public Medicine getAlternative() { return alternative; }
    public void setAlternative(Medicine alternative) { this.alternative = alternative; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}