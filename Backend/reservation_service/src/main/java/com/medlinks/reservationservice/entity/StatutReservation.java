package com.medlinks.reservationservice.entity;

public enum StatutReservation {
    EN_ATTENTE, CONFIRMEE, REFUSEE, ANNULEE,
    // confirmée mais non retirée à temps (ou, avant décembre 2026, sans réponse de la pharmacie)
    EXPIREE,
    // remise au client : le stock est définitivement sorti
    RETIREE
}
