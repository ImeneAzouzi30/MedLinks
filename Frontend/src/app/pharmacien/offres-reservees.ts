import { Component } from '@angular/core';
import { ReservationsOffres } from '../offres/reservations-offres';
import { EntetePage } from '../partage/entete-page';

/** Réservations d'offres du pharmacien, sans quitter son espace. */
@Component({
  selector: 'app-offres-reservees',
  imports: [EntetePage, ReservationsOffres],
  template: `
    <app-entete-page titre="Mes réservations d’offres" sousTitre="Vos demandes auprès des laboratoires" />
    <app-reservations-offres #offres />
    @if (!offres.nombre()) {<p class="gris">Aucune réservation d’offre.</p>}
  `,
})
export class OffresReservees {}