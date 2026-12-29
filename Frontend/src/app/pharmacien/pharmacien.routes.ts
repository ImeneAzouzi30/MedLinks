import { Routes } from '@angular/router';
import { Offres } from '../offres/offres';
import { EspacePharmacien } from './espace-pharmacien';
import { FichePharmacien } from './fiche-pharmacien';
import { Inscription } from './inscription';
import { NotificationsPharmacien } from './notifications-pharmacien';
import { OffresReservees } from './offres-reservees';
import { PharmacieAcceptee } from './pharmacie-acceptee';
import { ReservationsPharmacien } from './reservations-pharmacien';
import { StockPharmacien } from './stock-pharmacien';
import { TableauPharmacien } from './tableau-pharmacien';

export const routesPharmacien: Routes = [
  {
    path: '',
    component: EspacePharmacien,
    children: [
      { path: 'fiche', title: 'Ma pharmacie | MedLinks', component: FichePharmacien },
      { path: 'notifications', title: 'Notifications | MedLinks', component: NotificationsPharmacien },
      { path: 'inscription', title: 'Créer ma pharmacie | MedLinks', component: Inscription },
      {
        path: '',
        component: PharmacieAcceptee,
        children: [
          { path: '', pathMatch: 'full', title: 'Tableau de bord | MedLinks', component: TableauPharmacien },
          { path: 'reservations', title: 'Réservations | MedLinks', component: ReservationsPharmacien },
          { path: 'stock', title: 'Stock | MedLinks', component: StockPharmacien },
          { path: 'offres', title: 'Offres des laboratoires | MedLinks', component: Offres },
          { path: 'offres-reservees', title: 'Mes réservations d’offres | MedLinks', component: OffresReservees },
        ],
      },
    ],
  },
];