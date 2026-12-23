package com.medlinks.reservationservice.entity;

public enum StatutReservation {
    EN_ATTENTE, CONFIRMEE, REFUSEE, ANNULEE,
    // sans réponse de la pharmacie, ou confirmée mais non retirée à temps
    EXPIREE,
    // remise au client : le stock est définitivement sorti
    RETIREE
}
