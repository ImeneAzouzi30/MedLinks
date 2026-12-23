package com.medlinks.reservationservice.entity;

// où en est l'échange avec Pharmacy_service
// DEMANDE et A_LIBERER attendent une réponse : le message est renvoyé tant qu'elle n'arrive pas
public enum EtatStock {
    DEMANDE, BLOQUE, REFUSE, A_LIBERER, LIBERE
}
