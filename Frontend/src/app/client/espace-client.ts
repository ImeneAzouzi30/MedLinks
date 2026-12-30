import { AnnonceValidation } from '../fournisseur/annonce-validation';
import { Avis } from '../partage/avis';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth.service';
import { ActionsCompte } from '../partage/actions-compte';
import { Icone } from '../partage/icone';
import { Logo } from '../partage/logo';
import { Toasts } from '../partage/toasts';
import { PanierService } from '../services/panier.service';
import { BoiteClient } from './boite-client';

/** En-tête et pied de page communs aux écrans du client. */
@Component({
  selector: 'app-espace-client',
  imports: [ActionsCompte, Avis, Icone, Logo, RouterLink, RouterLinkActive, RouterOutlet, Toasts],
  // ici et non à la racine : les notifications sont relues à chaque ouverture du site client
  providers: [BoiteClient],
  template: `
    <header>
      <div class="cadre haut">
        <app-logo />
        <div class="compte">
          @if (!auth.estFournisseur() && auth.espace(); as e) {<a class="btn nuit" [routerLink]="e">Mon espace</a>}
          <app-actions-compte />
        </div>
      </div>
      <nav aria-label="Navigation principale">
        <div class="cadre">
          <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page"><app-icone class="petit" nom="maison" />Accueil</a>
          <a routerLink="/medicaments" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="loupe" /><span class="long">Trouver un médicament</span><span class="petit">Rechercher</span></a>
          @if (auth.profil() && !auth.estFournisseur()) {<a routerLink="/ordonnances" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="document" />Ordonnances</a>}
          @if (auth.estFournisseur()) {<a routerLink="/fournisseur" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page"><app-icone class="petit" nom="boite" />Mes offres</a>
            <a routerLink="/fournisseur/reservations" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="liste" /><span class="long">Réservations reçues</span><span class="petit">Réservations</span></a>}
          @else {<a routerLink="/offres" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="boite" />Offres</a>}
          @if (auth.profil() && !auth.estFournisseur()) {
            <a routerLink="/panier" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone nom="panier" />Panier@if (panier.nombre(); as n) {<b>{{ n }}<span class="lecteur"> médicaments</span></b>}</a>
          }
          @if (!auth.estFournisseur()) {
            @if (auth.profil()) {<a routerLink="/reservations" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="liste" /><span class="long">Mes réservations</span><span class="petit">Réservations</span></a>}
          }
          @if (auth.profil()) {<a routerLink="/notifications" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone nom="cloche" />Notifications@if (boite.nonLues(); as n) {<b>{{ n }}<span class="lecteur"> non lues</span></b>}</a>}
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
        <div><strong>Clients</strong><a routerLink="/medicaments">Trouver un médicament</a>@if (auth.profil() && !auth.estFournisseur()) {<a routerLink="/reservations">Mes réservations</a><a routerLink="/ordonnances">Mes ordonnances</a>}</div>
        <div><strong>Besoin d’aide ?</strong><a routerLink="/aide">Questions fréquentes</a><a routerLink="/aide" fragment="contact">Contact</a><a routerLink="/mentions-legales">Mentions légales</a></div>
      </div>
      <p class="cadre mention">MedLinks, projet étudiant</p>
    </footer>
    @if (annonce.visible()) {
      <div class="annonce">
        <app-avis titre="Votre compte est validé" texte="L’administrateur a accepté votre profil. Vous pouvez publier des offres." [succes]="true">
          <button class="btn" type="button" (click)="annonce.lire()">OK</button>
        </app-avis>
      </div>
    }
    <app-toasts page="/notifications" [messages]="boite.messages()" (lu)="boite.lire([$event])" />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    .annonce { position: fixed; right: 20px; bottom: 90px; z-index: 20; width: min(400px, calc(100vw - 40px)); }
    main { flex: 1; }
    .haut { padding-block: 14px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 28px; }
    .compte { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-left: auto; }
    .petit { display: none; }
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
    /* téléphone : le menu passe en bas, le contenu commence en haut */
    @media (max-width: 600px) {
      :host { padding-bottom: 72px; }
      .haut { gap: 10px; }
      nav { position: fixed; inset: auto 0 0; z-index: 15; }
      nav .cadre { width: 100%; max-width: none; padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 2px; border-radius: 24px 24px 0 0; }
      nav a { position: relative; flex-direction: column; justify-content: center; gap: 3px; min-height: 54px; padding: 0 2px; border-radius: 18px; font-size: 11px; }
      nav a app-icone { margin: 0; }
      nav b { position: absolute; top: 0; right: 8px; margin: 0; min-width: 20px; padding: 0 5px; font-size: 12px; }
      .petit { display: inline-flex; }
      .long { display: none; }
    }
  `,
})
export class EspaceClient {
  protected readonly boite = inject(BoiteClient);
  protected readonly annonce = inject(AnnonceValidation);
  protected readonly panier = inject(PanierService);
  protected readonly auth = inject(AuthService);
}