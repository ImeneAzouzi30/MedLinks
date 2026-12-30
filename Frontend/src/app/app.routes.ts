import { Routes } from '@angular/router';
import { gardeAdministrateur } from './administrateur/garde-administrateur';
import { gardeFournisseur, gardeSansFournisseur } from './fournisseur/garde-fournisseur';
import { gardeConnexion } from './garde-connexion';
import { gardePharmacien } from './pharmacien/garde-pharmacien';

export const routes: Routes = [
  { path: 'connexion', title: 'Connexion | MedLinks', loadComponent: () => import('./client/connexion').then((m) => m.Connexion) },
  {
    path: 'pharmacien',
    canActivate: [gardePharmacien],
    loadChildren: () => import('./pharmacien/pharmacien.routes').then((m) => m.routesPharmacien),
  },
  {
    path: 'administrateur',
    canActivate: [gardeAdministrateur],
    loadChildren: () => import('./administrateur/administrateur.routes').then((m) => m.routesAdministrateur),
  },
  {
    path: '',
    loadComponent: () => import('./client/espace-client').then((m) => m.EspaceClient),
    children: [
      { path: '', pathMatch: 'full', title: 'MedLinks', loadComponent: () => import('./client/accueil').then((m) => m.Accueil) },
      { path: 'urgence', title: 'Recherche urgente | MedLinks', loadComponent: () => import('./client/urgence').then((m) => m.Urgence) },
      { path: 'recherche', title: 'Trouver un médicament | MedLinks', loadComponent: () => import('./client/recherche').then((m) => m.Recherche) },
      { path: 'pharmacies/:id', title: 'Pharmacie | MedLinks', loadComponent: () => import('./client/fiche-pharmacie').then((m) => m.FichePharmacie) },
      { path: 'medicaments', loadChildren: () => import('./medicine/medicine.routes').then((m) => m.routesMedicamentsClient) },
      { path: 'panier', title: 'Mon panier | MedLinks', canActivate: [gardeConnexion, gardeSansFournisseur], loadComponent: () => import('./client/panier').then((m) => m.Panier) },
      { path: 'reservations', title: 'Mes réservations | MedLinks', canActivate: [gardeConnexion, gardeSansFournisseur], loadComponent: () => import('./client/mes-reservations').then((m) => m.MesReservations) },
      { path: 'ordonnances', title: 'Mes ordonnances | MedLinks', canActivate: [gardeConnexion, gardeSansFournisseur], loadComponent: () => import('./client/ordonnances').then((m) => m.Ordonnances) },
      { path: 'notifications', title: 'Notifications | MedLinks', canActivate: [gardeConnexion], loadComponent: () => import('./client/notifications-client').then((m) => m.NotificationsClient) },
      { path: 'fournisseur', canActivate: [gardeFournisseur], loadChildren: () => import('./fournisseur/fournisseur.routes').then((m) => m.routesFournisseur) },
      { path: 'offres', title: 'Offres | MedLinks', canActivate: [gardeSansFournisseur], loadComponent: () => import('./offres/offres').then((m) => m.Offres) },
      { path: 'aide', title: 'Aide et contact | MedLinks', loadComponent: () => import('./client/aide').then((m) => m.Aide) },
      { path: 'mentions-legales', title: 'Mentions légales | MedLinks', loadComponent: () => import('./client/mentions-legales').then((m) => m.MentionsLegales) },
      { path: '**', title: 'Page introuvable | MedLinks', loadComponent: () => import('./client/introuvable').then((m) => m.Introuvable) },
    ],
  },
];