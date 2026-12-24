import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ActionsCompte } from '../partage/actions-compte';
import { Icone } from '../partage/icone';
import { Logo } from '../partage/logo';
import { Toasts } from '../partage/toasts';
import { PanierService } from '../services/panier.service';
import { BoiteClient } from './boite-client';

/** En-tête et pied de page communs aux écrans du client. */
@Component({
  selector: 'app-espace-client',
  imports: [ActionsCompte, FormsModule, Icone, Logo, RouterLink, RouterLinkActive, RouterOutlet, Toasts],
  // ici et non à la racine : les notifications sont relues à chaque ouverture du site client
  providers: [BoiteClient],
  template: `
    <header>
      <div class="cadre haut">
        <app-logo />
        <form role="search" (ngSubmit)="chercher()">
          <app-icone nom="loupe" />
          <input name="q" list="medicaments" [(ngModel)]="texte" aria-label="Rechercher un médicament" placeholder="Rechercher un médicament" />
        </form>
        <app-actions-compte />
      </div>
      <nav aria-label="Navigation principale">
        <div class="cadre">
          <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Accueil</a>
          <a routerLink="/recherche" routerLinkActive="actif" ariaCurrentWhenActive="page">Trouver un médicament</a>
          <a routerLink="/panier" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone nom="panier" />Panier@if (panier.nombre(); as n) {<b>{{ n }}<span class="lecteur"> médicaments</span></b>}</a>
          <a routerLink="/reservations" routerLinkActive="actif" ariaCurrentWhenActive="page">Mes réservations</a>
          <a routerLink="/notifications" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone nom="cloche" />Notifications@if (boite.nonLues(); as n) {<b>{{ n }}<span class="lecteur"> non lues</span></b>}</a>
        </div>
      </nav>
    </header>
    <main><router-outlet /></main>
    <footer>
      <div class="cadre colonnes-pied">
        <div class="presentation">
          <app-logo />
          <p>Trouvez la pharmacie qui a votre médicament, réservez-le et retirez-le sur place.</p>
        </div>
        <div><strong>Clients</strong><a routerLink="/recherche">Trouver un médicament</a><a routerLink="/reservations">Mes réservations</a></div>
        <div><strong>Professionnels</strong><a routerLink="/pharmacien">Espace pharmacien</a><a routerLink="/administrateur">Espace administrateur</a></div>
      </div>
      <p class="cadre mention">MedLinks, projet étudiant</p>
    </footer>
    <app-toasts page="/notifications" [messages]="boite.messages()" (lu)="boite.lire([$event])" />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    main { flex: 1; }
    .haut { padding-block: 14px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 28px; }
    form { flex: 1 1 300px; max-width: 520px; display: flex; align-items: center; gap: 10px; padding: 0 16px; border: 1.5px solid var(--contour); border-radius: 99px; background: #fff; box-shadow: var(--creux); color: var(--gris); }
    form:focus-within { outline: 3px solid var(--turquoise); outline-offset: 2px; }
    input { flex: 1; min-width: 0; min-height: 44px; border: 0; outline: 0 !important; background: none; font: inherit; font-size: 16px; color: var(--texte); }
    nav .cadre { width: calc(100% - 32px); max-width: 1240px; padding: 8px 12px; display: flex; flex-wrap: wrap; gap: 4px 8px; border-radius: 30px; background: var(--bleu); box-shadow: var(--relief-plaque); }
    nav a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; box-sizing: border-box; border-radius: 99px; color: #fff; font-size: 15px; font-weight: 700; text-decoration: none; }
    nav a app-icone { margin-right: 6px; }
    b { margin-left: 8px; min-width: 24px; box-sizing: border-box; padding: 2px 7px; border-radius: 99px; background: #ff8a84; box-shadow: inset 2px 2px 3px rgb(255 255 255 / 0.5), inset -2px -2px 4px rgb(122 20 20 / 0.3); color: var(--nuit); font-size: 14px; text-align: center; }
    .lecteur { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    nav a.actif { background: var(--fonce); box-shadow: var(--creux-couleur); }
    @media (hover: hover) { nav a:not(.actif):hover { background: #0069a3; } }
    nav a:focus-visible { outline-color: #fff; outline-offset: -3px; }
    footer { border-radius: 48px 48px 0 0; background: #c3eaf7; box-shadow: inset 0 7px 12px rgb(255 255 255 / 0.7); font-size: 15px; }
    .colonnes-pied { padding-block: 48px 16px; display: flex; flex-wrap: wrap; gap: 32px 64px; }
    .colonnes-pied > div { flex: 1 1 160px; display: flex; flex-direction: column; align-items: flex-start; }
    .colonnes-pied .presentation { flex: 2 1 280px; }
    .presentation p { margin: 14px 0 0; max-width: 360px; line-height: 1.6; }
    strong { font-family: var(--titres); color: var(--nuit); margin-bottom: 6px; }
    footer a { padding: 6px 0; }
    .mention { margin-block: 0; padding-block: 16px 24px; font-size: 14px; }
  `,
})
export class EspaceClient {
  protected readonly boite = inject(BoiteClient);
  protected readonly panier = inject(PanierService);
  private readonly router = inject(Router);
  protected readonly texte = signal('');

  protected chercher(): void {
    const q = this.texte().trim();
    if (!q) return;
    this.router.navigate(['/recherche'], { queryParams: { q } });
    this.texte.set('');
  }
}
