import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth.service';
import { PharmacieCourante } from './pharmacie-courante';
import { SansPharmacie } from './sans-pharmacie';

/** Tableau de bord, réservations et stock : seulement quand l'administrateur a accepté la pharmacie. */
@Component({
  selector: 'app-pharmacie-acceptee',
  imports: [RouterOutlet, SansPharmacie],
  template: `@if (courante.acceptee()) {<router-outlet />} @else {<app-sans-pharmacie />}`,
})
export class PharmacieAcceptee {
  protected readonly courante = inject(PharmacieCourante);

  constructor() {
    const router = inject(Router);
    const auth = inject(AuthService);
    effect(() => {
      // sans profil : le pharmacien vient de se déconnecter
      if (!auth.profil() || !this.courante.liste.donnees() || this.courante.acceptee()) return;
      router.navigateByUrl(this.courante.pharmacie() ? '/pharmacien/fiche' : '/pharmacien/inscription', { replaceUrl: true });
    });
  }
}
