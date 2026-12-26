package com.medlinks.pharmacyservice.dto;

// numéro tunisien à 8 chiffres, avec ou sans +216 et espaces
final class Telephone {
    static final String FORMAT = "(\\+216 ?)?\\d{2} ?\\d{3} ?\\d{3}";
    static final String MESSAGE = "le numéro doit avoir 8 chiffres";

    private Telephone() {}
}
