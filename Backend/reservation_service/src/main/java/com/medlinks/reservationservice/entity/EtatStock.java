package com.medlinks.reservationservice.entity;

// où en est l'échange avec Pharmacy_service
// DEMANDE et A_LIBERER attendent une réponse : le message est renvoyé tant qu'elle n'arrive pas
public enum EtatStock {
    // AUCUN : rien n'est mis de côté tant que le pharmacien n'a pas confirmé
    // REMIS : Pharmacy_service sait que les boîtes ont été données au client
    AUCUN, DEMANDE, BLOQUE, REFUSE, A_LIBERER, LIBERE, REMIS
}
