import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Coque, EntreeMenu } from '../partage/coque';
import { Toasts } from '../partage/toasts';
import { NOUVEAU, PharmacieCourante } from './pharmacie-courante';

@Component({
  selector: 'app-espace-pharmacien',
  imports: [Coque, FormsModule, Toasts],
  // ici et non dans les routes : l'état est relu à chaque ouverture de l'espace
  providers: [PharmacieCourante],
  template: `
    <app-coque role="Pharmacien" [menu]="menu()">
      @if (courante.liste.donnees(); as liste) {
        @if (liste.length) {
          <select aria-label="Pharmacien connecté, provisoire" [ngModel]="courante.pharmacieId() ?? nouveau" (ngModelChange)="courante.choisir($event)">
            @for (p of liste; track p.id) {<option [ngValue]="p.id">{{ p.nom }}</option>}
            <option [ngValue]="nouveau">Nouveau compte</option>
          </select>
        }
      }
    </app-coque>
    <app-toasts page="/pharmacien/notifications" [messages]="courante.messages()" (lu)="courante.lire([$event])" />
  `,
  styles: `
    select { width: 100%; min-height: 44px; margin-top: 6px; padding: 0 8px; border: 1px solid var(--clair); border-radius: 18px; background: var(--nuit); box-shadow: var(--creux-couleur); color: #fff; font: inherit; font-weight: 700; }
  `,
})
export class EspacePharmacien {
  protected readonly courante = inject(PharmacieCourante);
  protected readonly nouveau = NOUVEAU;
  // un pharmacien n'a qu'une pharmacie : la création disparaît dès qu'il en a une
  protected readonly menu = computed<EntreeMenu[]>(() => this.courante.liste.donnees() && !this.courante.pharmacie() ? [
    { texte: 'Créer ma pharmacie', lien: '/pharmacien/inscription', icone: 'plus' },
  ] : [
    { texte: 'Tableau de bord', lien: '/pharmacien', icone: 'grille', exact: true },
    { texte: 'Réservations', lien: '/pharmacien/reservations', icone: 'liste' },
    { texte: 'Stock', lien: '/pharmacien/stock', icone: 'boite' },
    { texte: 'Ma pharmacie', lien: '/pharmacien/fiche', icone: 'croix' },
    { texte: 'Notifications', lien: '/pharmacien/notifications', icone: 'cloche', nombre: this.courante.nonLues() },
  ]);
}
