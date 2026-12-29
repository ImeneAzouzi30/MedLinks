import { Component, computed, inject } from '@angular/core';
import { Coque, EntreeMenu } from '../partage/coque';
import { Toasts } from '../partage/toasts';
import { PharmacieCourante } from './pharmacie-courante';

@Component({
  selector: 'app-espace-pharmacien',
  imports: [Coque, Toasts],
  // ici et non dans les routes : l'état est relu à chaque ouverture de l'espace
  providers: [PharmacieCourante],
  template: `
    <app-coque role="Pharmacien" [menu]="menu()" />
    <app-toasts page="/pharmacien/notifications" [messages]="courante.messages()" (lu)="courante.lire([$event])" />
  `,
})
export class EspacePharmacien {
  protected readonly courante = inject(PharmacieCourante);
  // avant l'accord de l'administrateur : la pharmacie (à créer ou en vérification) et les notifications
  protected readonly menu = computed<EntreeMenu[]>(() => {
    if (!this.courante.liste.donnees()) return [];
    const fiche: EntreeMenu = { texte: 'Ma pharmacie', lien: '/pharmacien/fiche', icone: 'croix' };
    const notifications: EntreeMenu = { texte: 'Notifications', lien: '/pharmacien/notifications', icone: 'cloche', nombre: this.courante.nonLues() };
    if (!this.courante.pharmacie()) return [{ texte: 'Créer ma pharmacie', lien: '/pharmacien/inscription', icone: 'plus' }, notifications];
    if (!this.courante.acceptee()) return [fiche, notifications];
    return [
      { texte: 'Tableau de bord', lien: '/pharmacien', icone: 'grille', exact: true },
      { texte: 'Réservations', lien: '/pharmacien/reservations', icone: 'liste' },
      { texte: 'Stock', lien: '/pharmacien/stock', icone: 'boite' },
      { texte: 'Offres des laboratoires', lien: '/pharmacien/offres', icone: 'boite', exact: true },
      { texte: 'Mes réservations d’offres', lien: '/pharmacien/offres-reservees', icone: 'liste' },
      fiche,
      notifications,
    ];
  });
}