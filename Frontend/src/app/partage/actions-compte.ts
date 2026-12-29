import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { messageErreur } from '../services/chargement';
import { nomRole } from '../services/formats';
import { Fenetre } from './fenetre';

@Component({
  selector: 'app-actions-compte',
  imports: [Fenetre, FormsModule, RouterLink],
  template: `
    @if (auth.estConnecte()) {
      @if (auth.profil(); as profil) {
        <button
          class="profil"
          type="button"
          (click)="profilOuvert.set(true)"
          [attr.aria-label]="'Afficher le profil de ' + profil.prenom + ' ' + profil.nom"
        >
          <span class="avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2H4Z" /></svg>
          </span>
          <span class="identite"><strong>{{ profil.prenom }} {{ profil.nom }}</strong><small>Mon profil</small></span>
        </button>
      } @else {
        <button class="profil" type="button" (click)="profilOuvert.set(true)">Profil indisponible</button>
      }
      <button class="btn danger-clair deconnexion" type="button" (click)="deconnecter()" aria-label="Déconnexion" title="Déconnexion">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l4 4-4 4m4-4H3" /></svg>
      </button>
    } @else {
      <a class="btn clair" routerLink="/connexion">Connexion</a>
    }

    @if (profilOuvert()) {
      <app-fenetre titre="Mon profil" (ferme)="fermerProfil()">
        <button class="fermer" type="button" aria-label="Fermer le profil" title="Fermer" (click)="fermerProfil()" [disabled]="envoi()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        @if (auth.profil(); as profil) {
          @if (edition()) {
            <form class="formulaire-profil" (ngSubmit)="enregistrerProfil(profil.id)">
              <label class="champ">Prénom
                <input name="prenom" autocomplete="given-name" [(ngModel)]="prenom" required />
              </label>
              <label class="champ">Nom
                <input name="nom" autocomplete="family-name" [(ngModel)]="nom" required />
              </label>
              <label class="champ">Adresse e-mail
                <input name="email" type="email" autocomplete="email" [(ngModel)]="email" required />
              </label>
              <label class="champ">Téléphone
                <input name="telephone" type="tel" autocomplete="tel" [(ngModel)]="telephone" required />
              </label>
              <label class="champ">Nouveau mot de passe (facultatif)
                <input name="motDePasse" type="password" autocomplete="new-password" [(ngModel)]="motDePasse" />
              </label>
              @if (erreurProfil()) {
                <p class="erreur-profil" role="alert">{{ erreurProfil() }}</p>
              }
              <div class="actions-fenetre">
                <button class="btn clair" type="button" (click)="annulerEdition()" [disabled]="envoi()">Annuler</button>
                <button class="btn" type="submit" [disabled]="envoi()">Enregistrer</button>
              </div>
            </form>
          } @else {
            <section class="fiche-profil">
              <div class="entete-profil">
                <span class="initiales" aria-hidden="true">{{ initiales(profil.prenom, profil.nom) }}</span>
                <div>
                  <h3>{{ profil.prenom }} {{ profil.nom }}</h3>
                  <span class="role">{{ nomRole(profil.role) }}</span>
                </div>
              </div>
              <div class="details">
                <div class="detail">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
                  <div><span>Adresse e-mail</span><strong>{{ profil.email }}</strong></div>
                </div>
                <div class="detail">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z" /></svg>
                  <div><span>Téléphone</span><strong>{{ profil.telephone || 'Non renseigné' }}</strong></div>
                </div>
              </div>
            </section>
            @if (auth.estFournisseur()) {
              <a class="detail fiche-fournisseur" routerLink="/fournisseur/profil" (click)="fermerProfil()">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V5l8-2v18M12 9h8v12H4M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2" /></svg>
                <div><strong>Mon profil fournisseur</strong><span>Nom, type, téléphone, gouvernorat</span></div>
                <b aria-hidden="true">›</b>
              </a>
            }
            @if (confirmationProfil()) {
              <p class="confirmation-profil" role="status">{{ confirmationProfil() }}</p>
            }
            <div class="actions-fenetre">
              <button class="btn clair" type="button" (click)="fermerProfil()">Fermer</button>
              <button class="btn" type="button" (click)="ouvrirEdition(profil)">Modifier</button>
            </div>
          }
        } @else {
          <p role="status">Reconnectez-vous pour afficher les informations de votre profil.</p>
        }
      </app-fenetre>
    }
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .profil { min-width: 0; min-height: 48px; display: inline-flex; align-items: center; gap: 10px; padding: 5px 14px 5px 6px; border: 1.5px solid var(--ligne); border-radius: 99px; background: var(--pate); box-shadow: var(--relief-petit); color: var(--texte); font: inherit; text-align: left; cursor: pointer; }
    .profil:hover { border-color: var(--turquoise); }
    .avatar { width: 36px; height: 36px; flex: none; display: grid; place-items: center; border-radius: 50%; background: var(--ciel); box-shadow: var(--relief-petit); color: var(--bleu); }
    .avatar svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .identite { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .identite strong { max-width: 180px; overflow: hidden; color: var(--nuit); font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
    .identite small { color: var(--gris); font-size: 12px; }
    .deconnexion { width: 46px; min-width: 46px; padding: 0; }
    .deconnexion svg { width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .fermer { position: absolute; top: 20px; right: 20px; width: 40px; height: 40px; display: grid; place-items: center; border: 0; border-radius: 50%; background: transparent; color: var(--gris); cursor: pointer; }
    .fermer:disabled { opacity: 0.5; cursor: default; }
    .fermer:hover { background: var(--ciel); color: var(--nuit); }
    .fermer svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
    .fiche-profil { padding: 18px; border: 1px solid var(--ligne); border-radius: 28px; background: var(--brume); }
    .entete-profil { display: flex; align-items: center; gap: 14px; padding-bottom: 16px; border-bottom: 1px solid var(--ligne); }
    .initiales { width: 64px; height: 64px; flex: none; display: grid; place-items: center; border-radius: 50%; background: #dceefe; box-shadow: var(--relief-petit); color: var(--fonce); font: 800 21px var(--titres); }
    h3 { margin: 0; padding-right: 36px; font-size: 22px; }
    .role { display: inline-flex; margin-top: 6px; padding: 4px 10px; border-radius: 99px; background: var(--pale); color: var(--fonce); font-size: 13px; font-weight: 700; }
    .details { display: grid; gap: 10px; margin-top: 16px; }
    .detail { min-width: 0; display: flex; align-items: flex-start; gap: 12px; padding: 13px 14px; border: 1px solid var(--ligne); border-radius: 18px; background: #fff; box-shadow: var(--relief-petit); }
    .detail svg { width: 18px; height: 18px; flex: none; margin-top: 2px; fill: none; stroke: var(--fonce); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .detail div { min-width: 0; display: grid; gap: 2px; }
    .detail span { color: var(--gris); font-size: 13px; }
    .detail strong { overflow-wrap: anywhere; color: var(--nuit); font-size: 15px; }
    .fiche-fournisseur { margin-top: 12px; align-items: center; text-decoration: none; }
    .fiche-fournisseur:hover { border-color: var(--turquoise); }
    .fiche-fournisseur b { margin-left: auto; font-size: 26px; color: var(--fonce); }
    .formulaire-profil { display: grid; gap: 14px; padding-top: 8px; }
    .erreur-profil, .confirmation-profil { margin: 0; font-weight: 700; }
    .erreur-profil { color: var(--rouge); }
    .confirmation-profil { margin-top: 12px; color: #17613d; }
    @media (max-width: 600px) {
      .identite { display: none; }
      .profil:has(.avatar) { padding-right: 6px; }
      .fiche-profil { padding: 14px; }
      .initiales { width: 54px; height: 54px; }
    }
  `,
})
export class ActionsCompte {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly profilOuvert = signal(false);
  protected readonly edition = signal(false);
  protected readonly envoi = signal(false);
  protected readonly erreurProfil = signal('');
  protected readonly confirmationProfil = signal('');
  protected prenom = '';
  protected nom = '';
  protected email = '';
  protected telephone = '';
  protected motDePasse = '';

  protected ouvrirEdition(profil: { prenom: string; nom: string; email: string; telephone: string | null }): void {
    this.prenom = profil.prenom;
    this.nom = profil.nom;
    this.email = profil.email;
    this.telephone = profil.telephone ?? '';
    this.motDePasse = '';
    this.erreurProfil.set('');
    this.confirmationProfil.set('');
    this.edition.set(true);
  }

  protected annulerEdition(): void {
    if (this.envoi()) return;
    this.motDePasse = '';
    this.erreurProfil.set('');
    this.edition.set(false);
  }

  protected fermerProfil(): void {
    if (this.envoi()) return;
    this.profilOuvert.set(false);
    this.edition.set(false);
    this.motDePasse = '';
  }

  protected enregistrerProfil(id: number): void {
    this.erreurProfil.set('');
    this.confirmationProfil.set('');
    this.envoi.set(true);
    const modification = {
      id,
      prenom: this.prenom,
      nom: this.nom,
      email: this.email,
      telephone: this.telephone,
      ...(this.motDePasse !== '' ? { motDePasse: this.motDePasse } : {}),
    };
    this.auth.modifierProfil(modification).subscribe({
      next: () => {
        this.envoi.set(false);
        this.motDePasse = '';
        this.edition.set(false);
        this.confirmationProfil.set('Votre profil a été mis à jour.');
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreurProfil.set(messageErreur(e));
      },
    });
  }

  protected initiales(prenom: string, nom: string): string {
    return `${prenom.trim().slice(0, 1)}${nom.trim().slice(0, 1)}`.toUpperCase();
  }

  protected readonly nomRole = nomRole;

  protected deconnecter(): void {
    this.auth.deconnecter();
    this.router.navigateByUrl('/connexion');
  }
}