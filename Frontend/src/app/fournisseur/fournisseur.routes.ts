import { Routes } from '@angular/router';
import { EspaceFournisseur } from './espace-fournisseur';
import { MesOffres } from './mes-offres';
import { ProfilFournisseur } from './profil-fournisseur';

export const routesFournisseur: Routes = [
  {
    path: '',
    component: EspaceFournisseur,
    children: [
      { path: '', pathMatch: 'full', title: 'Mes offres | MedLinks', component: MesOffres },
      { path: 'profil', title: 'Ma fiche fournisseur | MedLinks', component: ProfilFournisseur },
    ],
  },
];