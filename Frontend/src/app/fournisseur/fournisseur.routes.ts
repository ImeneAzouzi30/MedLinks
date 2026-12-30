import { Routes } from '@angular/router';
import { EspaceFournisseur } from './espace-fournisseur';
import { MesOffres } from './mes-offres';
import { ProfilFournisseur } from './profil-fournisseur';
import { ReservationsRecues } from './reservations-recues';

export const routesFournisseur: Routes = [
  {
    path: '',
    component: EspaceFournisseur,
    children: [
      { path: '', pathMatch: 'full', title: 'Mes offres | MedLinks', component: MesOffres },
      { path: 'reservations', title: 'Réservations reçues | MedLinks', component: ReservationsRecues },
      { path: 'profil', title: 'Ma fiche fournisseur | MedLinks', component: ProfilFournisseur },
    ],
  },
];