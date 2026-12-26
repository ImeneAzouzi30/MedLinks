import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { versConnexion } from '../garde-connexion';

export const gardeAdministrateur: CanActivateFn = (_, etat) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.estAdministrateur()) return true;
  return auth.estConnecte() ? router.parseUrl('/') : versConnexion(router, etat.url);
};
