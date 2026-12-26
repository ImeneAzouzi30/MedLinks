import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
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
    effect(() => {
      if (!this.courante.liste.donnees() || this.courante.acceptee()) return;
      router.navigateByUrl(this.courante.pharmacie() ? '/pharmacien/fiche' : '/pharmacien/inscription', { replaceUrl: true });
    });
  }
}
