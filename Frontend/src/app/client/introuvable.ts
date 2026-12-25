import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Bandeau } from '../partage/bandeau';

/** Adresse qui ne correspond à aucune page. */
@Component({
  selector: 'app-introuvable',
  imports: [Bandeau, RouterLink],
  template: `
    <app-bandeau titre="Page introuvable" sousTitre="Cette adresse n’existe pas sur MedLinks" />
    <div class="cadre page">
      <p>Aucune page ne correspond à <strong>{{ adresse }}</strong>. Vérifiez l’adresse, ou repartez d’ici :</p>
      <div class="rangee">
        <a class="btn" routerLink="/medicaments">Trouver un médicament</a>
        <a class="btn clair" routerLink="/">Retour à l’accueil</a>
      </div>
    </div>
  `,
  styles: `p { margin: 0 0 20px; font-size: 18px; line-height: 1.6; overflow-wrap: anywhere; } .rangee { gap: 12px; }`,
})
export class Introuvable {
  protected readonly adresse = lisible(inject(Router).url.split(/[?#]/)[0]);
}

function lisible(url: string): string {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}
