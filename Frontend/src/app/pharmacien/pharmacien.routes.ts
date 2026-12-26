import { Routes } from '@angular/router';
import { EspacePharmacien } from './espace-pharmacien';
import { FichePharmacien } from './fiche-pharmacien';
import { Inscription } from './inscription';
import { NotificationsPharmacien } from './notifications-pharmacien';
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
        ],
      },
    ],
  },
];
