package com.medlinks.pharmacyservice.event;

/** Message de medicine-service ; seul le numéro du médicament est utile ici. */
public record MedicamentEvent(String type, Long medicineId) {}
