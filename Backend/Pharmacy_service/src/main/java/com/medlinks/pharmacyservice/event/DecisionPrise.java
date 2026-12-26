package com.medlinks.pharmacyservice.event;

// décision de l'administrateur, publiée dans l'application pour l'envoi de l'e-mail
public record DecisionPrise(String email, String pharmacie, boolean validee, String motif) {}
