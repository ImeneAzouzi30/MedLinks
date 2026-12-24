import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';

/** Page de connexion, qui ramène ensuite à `retour`. */
export function versConnexion(router: Router, retour: string): UrlTree {
  return router.createUrlTree(['/connexion'], { queryParams: { retour } });
}

/** Réservations et notifications : elles appartiennent à un compte. */
export const gardeConnexion: CanActivateFn = (_, etat) => {
  const router = inject(Router);
  return inject(AuthService).estConnecte() || versConnexion(router, etat.url);
};
