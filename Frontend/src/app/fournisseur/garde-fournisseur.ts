import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { versConnexion } from '../garde-connexion';

export const gardeFournisseur: CanActivateFn = (_, etat) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.estFournisseur()) return true;
  return auth.estConnecte() ? router.parseUrl('/') : versConnexion(router, etat.url);
};

/** Pages fermées aux fournisseurs (ordonnances, offres des autres). */
export const gardeSansFournisseur: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estFournisseur() ? inject(Router).parseUrl('/fournisseur') : true;
};