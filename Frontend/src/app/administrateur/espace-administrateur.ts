import { Component } from '@angular/core';
import { Coque, EntreeMenu } from '../partage/coque';

@Component({
  selector: 'app-espace-administrateur',
  imports: [Coque],
  template: `<app-coque role="Administrateur" [menu]="menu"><strong>Administration</strong></app-coque>`,
})
export class EspaceAdministrateur {
  protected readonly menu: EntreeMenu[] = [
    { texte: 'Tableau de bord', lien: '/administrateur', icone: 'grille', exact: true },
    { texte: 'Pharmacies', lien: '/administrateur/pharmacies', icone: 'croix' },
    { texte: 'Utilisateurs', lien: '/administrateur/utilisateurs', icone: 'liste' },
  ];
}
