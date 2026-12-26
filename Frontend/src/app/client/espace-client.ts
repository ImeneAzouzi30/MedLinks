import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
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
  imports: [ActionsCompte, FormsModule, Icone, Logo, RouterLink, RouterLinkActive, RouterOutlet, Toasts],
  // ici et non à la racine : les notifications sont relues à chaque ouverture du site client
  providers: [BoiteClient],
  template: `
    <header>
      <div class="cadre haut">
        <app-logo />
        @if (!recherche()) {<form role="search" [class.vide]="vide()" (ngSubmit)="chercher(champ)">
          <app-icone nom="loupe" />
          <input #champ name="q" list="medicaments" [(ngModel)]="texte" (ngModelChange)="vide.set(false)" (blur)="vide.set(false)" aria-label="Rechercher un médicament" [attr.aria-invalid]="vide()" [placeholder]="vide() ? 'Quel médicament cherchez-vous ?' : 'Rechercher un médicament'" />
        </form>}
        <div class="compte">
          @if (auth.espace(); as e) {<a class="btn nuit" [routerLink]="e">Mon espace</a>}
          <app-actions-compte />
        </div>
      </div>
      <nav aria-label="Navigation principale">
        <div class="cadre">
          <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page"><app-icone class="petit" nom="maison" />Accueil</a>
          <a routerLink="/medicaments" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="loupe" /><span class="long">Trouver un médicament</span><span class="petit">Rechercher</span></a>
          @if (auth.profil()) {<a routerLink="/ordonnances" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="document" />Ordonnances</a>}
          <a routerLink="/panier" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone nom="panier" />Panier@if (panier.nombre(); as n) {<b>{{ n }}<span class="lecteur"> médicaments</span></b>}</a>
          @if (auth.profil()) {<a routerLink="/reservations" routerLinkActive="actif" ariaCurrentWhenActive="page"><app-icone class="petit" nom="liste" /><span class="long">Mes réservations</span><span class="petit">Réservations</span></a>}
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
        <div><strong>Clients</strong><a routerLink="/medicaments">Trouver un médicament</a>@if (auth.profil()) {<a routerLink="/reservations">Mes réservations</a><a routerLink="/ordonnances">Mes ordonnances</a>}</div>
        <div><strong>Besoin d’aide ?</strong><a routerLink="/aide">Questions fréquentes</a><a routerLink="/aide" fragment="contact">Contact</a><a routerLink="/mentions-legales">Mentions légales</a></div>
      </div>
      <p class="cadre mention">MedLinks, projet étudiant</p>
    </footer>
    <app-toasts page="/notifications" [messages]="boite.messages()" (lu)="boite.lire([$event])" />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    main { flex: 1; }
    .haut { padding-block: 14px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 28px; }
    .compte { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-left: auto; }
    .petit { display: none; }
    form { flex: 1 1 300px; max-width: 520px; display: flex; align-items: center; gap: 10px; padding: 0 16px; border: 1.5px solid var(--contour); border-radius: 99px; background: #fff; box-shadow: var(--creux); color: var(--gris); }
    form.vide { border-color: var(--bleu); }
    form.vide input::placeholder { color: var(--fonce); opacity: 1; }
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
    /* téléphone : le menu passe en bas, le contenu commence en haut */
    @media (max-width: 600px) {
      :host { padding-bottom: 72px; }
      .haut { gap: 10px; }
      form { flex-basis: 100%; order: 1; }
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
  protected readonly panier = inject(PanierService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly texte = signal('');
  protected readonly vide = signal(false);
  private readonly adresse = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url },
  );
  /** L'accueil, la recherche et le catalogue ont déjà leur propre formulaire. */
  protected readonly recherche = computed(() => ['/', '/recherche', '/medicaments'].includes(this.adresse().split(/[?#]/)[0]));

  protected chercher(champ: HTMLInputElement): void {
    const q = this.texte().trim();
    if (!q) {
      this.vide.set(true);
      champ.focus();
      return;
    }
    this.router.navigate(['/recherche'], { queryParams: { q } });
    this.texte.set('');
  }
}
