import { Routes } from '@angular/router';
import { DossierPharmacie } from './dossier-pharmacie';
import { EditionPharmacie } from './edition-pharmacie';
import { EspaceAdministrateur } from './espace-administrateur';
import { FournisseursAdministrateur } from './fournisseurs-administrateur';
import { OffresAdministrateur } from './offres-administrateur';
import { PharmaciesAdministrateur } from './pharmacies-administrateur';
import { ReservationsAdministrateur } from './reservations-administrateur';
import { TableauAdministrateur } from './tableau-administrateur';
import { UtilisateursAdministrateur } from './utilisateurs-administrateur';

export const routesAdministrateur: Routes = [
  {
    path: '',
    component: EspaceAdministrateur,
    children: [
      { path: '', pathMatch: 'full', title: 'Tableau de bord | MedLinks', component: TableauAdministrateur },
      { path: 'pharmacies', title: 'Pharmacies | MedLinks', component: PharmaciesAdministrateur },
      { path: 'fournisseurs', title: 'Fournisseurs | MedLinks', component: FournisseursAdministrateur },
      { path: 'offres', title: 'Offres fournisseurs | MedLinks', component: OffresAdministrateur },
      { path: 'reservations', title: 'Réservations | MedLinks', component: ReservationsAdministrateur },
      { path: 'medicaments', loadChildren: () => import('../medicine/medicine.routes').then((m) => m.routesMedicamentsAdmin) },
      { path: 'utilisateurs', title: 'Utilisateurs | MedLinks', component: UtilisateursAdministrateur },
      { path: 'pharmacies/nouvelle', title: 'Créer une pharmacie | MedLinks', component: EditionPharmacie },
      { path: 'pharmacies/:id', title: 'Dossier de pharmacie | MedLinks', component: DossierPharmacie },
      { path: 'pharmacies/:id/modifier', title: 'Modifier une pharmacie | MedLinks', component: EditionPharmacie },
    ],
  },
];
