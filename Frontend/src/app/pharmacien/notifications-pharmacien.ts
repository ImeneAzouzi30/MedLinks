import { Component, inject } from '@angular/core';
import { EntetePage } from '../partage/entete-page';
import { ListeNotifications } from '../partage/liste-notifications';
import { PharmacieCourante } from './pharmacie-courante';
import { SansPharmacie } from './sans-pharmacie';

@Component({
  selector: 'app-notifications-pharmacien',
  imports: [EntetePage, ListeNotifications, SansPharmacie],
  template: `
    @if (courante.pharmacie()) {
      <app-entete-page titre="Notifications" sousTitre="Décisions de l’administrateur et réservations des clients" />
      <app-liste-notifications [messages]="courante.messages()" [erreur]="courante.erreurMessages()" (lu)="courante.lire($event)" (relancer)="courante.relireMessages()" />
    } @else {
      <app-sans-pharmacie />
    }
  `,
})
export class NotificationsPharmacien {
  protected readonly courante = inject(PharmacieCourante);
}
