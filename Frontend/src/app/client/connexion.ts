import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, RoleCompte } from '../auth.service';
import { SceneGelule } from '../partage/scene-gelule';

@Component({
  selector: 'app-connexion',
  imports: [FormsModule, SceneGelule],
  template: `
    <main class="page-connexion">
      <section class="experience" aria-label="Connexion et création de compte MedLinks">
        <div class="presentation">
          <h1>Bienvenue chez MedLinks</h1>
          <p>Votre santé et vos pharmacies, plus proches de vous.</p>
          <app-scene-gelule />
        </div>

        <form (ngSubmit)="soumettre()">
          @if (inscription()) {
            <h2>Créer votre compte</h2>
            <p class="sous-titre">Rejoignez MedLinks pour trouver les pharmacies près de vous.</p>

            <label class="champ">Nom
              <input name="nom" autocomplete="family-name" [(ngModel)]="nom" required />
            </label>
            <label class="champ">Prénom
              <input name="prenom" autocomplete="given-name" [(ngModel)]="prenom" required />
            </label>
            <label class="champ">Adresse e-mail
              <input name="email" type="email" autocomplete="email" [(ngModel)]="email" required />
            </label>
            <label class="champ">Téléphone
              <input name="telephone" type="tel" autocomplete="tel" [(ngModel)]="telephone" required />
            </label>
            <label class="champ">Mot de passe
              <input name="motDePasse" type="password" autocomplete="new-password" [(ngModel)]="motDePasse" required />
            </label>
            <label class="champ">Votre rôle
              <select name="role" [(ngModel)]="role" required>
                <option value="PATIENT">Patient</option>
                <option value="FOURNISSEUR">Fournisseur</option>
                <option value="PHARMACIEN">Pharmacien</option>
              </select>
            </label>

            <button class="btn large" type="submit" [disabled]="envoi()">Créer mon compte</button>
            <p class="alternative">Vous avez déjà un compte ?
              <button class="lien" type="button" (click)="changerMode(false)">Se connecter</button>
            </p>
          } @else if (motDePasseOublie()) {
            <h2>Mot de passe oublié ?</h2>
            <p class="sous-titre">Saisissez votre adresse e-mail pour recevoir les instructions de réinitialisation.</p>

            <label class="champ">Adresse e-mail
              <input name="email" type="email" autocomplete="email" [(ngModel)]="email" required />
            </label>

            <button class="btn large" type="submit" [disabled]="envoi()">
              {{ envoi() ? 'Envoi en cours…' : 'Envoyer les instructions' }}
            </button>
            <p class="alternative">
              <button class="lien" type="button" (click)="retourConnexion()" [disabled]="envoi()">Retour à la connexion</button>
            </p>
          } @else {
            <h2>Connexion</h2>
            <p class="sous-titre">Connectez-vous à votre compte MedLinks.</p>

            <label class="champ">Adresse e-mail
              <input name="email" type="email" autocomplete="email" [(ngModel)]="email" required />
            </label>
            <label class="champ">Mot de passe
              <input name="motDePasse" type="password" autocomplete="current-password" [(ngModel)]="motDePasse" required />
            </label>

            <button class="lien lien-oublie" type="button" (click)="ouvrirMotDePasseOublie()">
              Mot de passe oublié ?
            </button>
            <button class="btn large" type="submit" [disabled]="envoi()">Se connecter</button>
            <p class="alternative">Vous n’avez pas encore de compte ?
              <button class="lien" type="button" (click)="changerMode(true)" [disabled]="envoi()">Créer un compte</button>
            </p>
          }
          @if (erreur()) {
            <p class="erreur" role="alert">{{ erreur() }}</p>
          }
          @if (confirmation()) {
            <p class="confirmation" role="status">{{ confirmation() }}</p>
          }
        </form>
      </section>
    </main>
  `,
  styles: `
    .page-connexion { min-height: 100dvh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; }
    .experience { width: min(1120px, 100%); box-sizing: border-box; padding: clamp(20px, 4vw, 48px); display: flex; align-items: center; gap: 32px; border-radius: 48px; background: #cfeefa; box-shadow: var(--relief); }
    .presentation { flex: 1 1 0; min-width: 0; }
    .presentation h1 { margin: 0; font-size: clamp(36px, 4.5vw, 58px); line-height: 1.05; }
    .presentation > p { margin: 14px 0 0; font-size: 19px; color: var(--nuit); }
    app-scene-gelule { display: block; margin-top: 8px; }
    form { flex: 1 1 0; min-width: 0; box-sizing: border-box; display: grid; gap: 16px; padding: clamp(22px, 3vw, 36px); border-radius: 36px; background: var(--pate); box-shadow: var(--relief); }
    h2 { margin: 0; font-size: 32px; }
    .sous-titre { margin: -10px 0 2px; color: var(--gris); }
    .alternative { margin: 0; text-align: center; }
    .alternative .lien { display: inline; min-height: unset; }
    .lien-oublie { justify-self: end; min-height: unset; }
    .erreur, .confirmation { margin: 0; text-align: center; font-weight: 700; }
    .erreur { color: var(--rouge); }
    .confirmation { color: #17613d; }
    @media (max-width: 760px) {
      .page-connexion { padding: 12px; }
      .experience { border-radius: 34px; }
      .experience { flex-direction: column; align-items: stretch; }
      .presentation, form { flex: 1 1 auto; width: 100%; }
      app-scene-gelule { max-width: 480px; margin-inline: auto; }
    }
  `,
})
export class Connexion {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  motDePasse = '';
  nom = '';
  prenom = '';
  telephone = '';
  role: RoleCompte = 'PATIENT';
  inscription = signal(false);
  motDePasseOublie = signal(false);
  envoi = signal(false);
  erreur = signal('');
  confirmation = signal('');

  soumettre(): void {
    if (this.inscription()) {
      this.creerCompte();
      return;
    }
    if (this.motDePasseOublie()) {
      this.envoyerInstructionsReinitialisation();
      return;
    }
    this.connecter();
  }

  changerMode(inscription: boolean): void {
    this.motDePasseOublie.set(false);
    this.inscription.set(inscription);
    this.erreur.set('');
    this.confirmation.set('');
  }

  ouvrirMotDePasseOublie(): void {
    this.inscription.set(false);
    this.motDePasseOublie.set(true);
    this.erreur.set('');
    this.confirmation.set('');
  }

  retourConnexion(): void {
    if (this.envoi()) return;
    this.motDePasseOublie.set(false);
    this.erreur.set('');
    this.confirmation.set('');
  }

  private envoyerInstructionsReinitialisation(): void {
    this.erreur.set('');
    this.confirmation.set('');
    this.envoi.set(true);
    this.auth.demanderReinitialisationMotDePasse(this.email).subscribe({
      next: () => {
        this.envoi.set(false);
        this.confirmation.set(
          'Si cette adresse est associée à un compte, vous recevrez les instructions de réinitialisation.',
        );
      },
      error: (e: { status?: number }) => {
        this.envoi.set(false);
        this.erreur.set(e.status === 429
          ? 'Trop de demandes. Veuillez réessayer plus tard.'
          : 'Impossible d’envoyer les instructions pour le moment. Réessayez plus tard.');
      },
    });
  }

  private connecter(): void {
    this.erreur.set('');
    this.confirmation.set('');
    this.auth.login(this.email, this.motDePasse).subscribe({
      next: (r) => {
        const role = r.utilisateur.role;
        const page = role === 'ADMIN' ? '/administrateur' : role === 'PHARMACIEN' ? '/pharmacien' : '/';
        this.router.navigateByUrl(page);
      },
      error: (e) =>
        this.erreur.set(e.status === 401 ? 'Email ou mot de passe incorrect' : 'Serveur injoignable'),
    });
  }

  private creerCompte(): void {
    this.erreur.set('');
    this.confirmation.set('');
    this.envoi.set(true);
    this.auth.creerCompte({
      nom: this.nom,
      prenom: this.prenom,
      email: this.email,
      motDePasse: this.motDePasse,
      telephone: this.telephone,
      role: this.role,
    }).subscribe({
      next: () => {
        this.envoi.set(false);
        this.changerMode(false);
        this.confirmation.set('Votre compte a été créé. Vous pouvez maintenant vous connecter.');
      },
      error: (e: { status?: number }) => {
        this.envoi.set(false);
        this.erreur.set(e.status === 409
          ? 'Cette adresse e-mail est déjà associée à un compte.'
          : e.status === 400
            ? 'Vérifiez les informations saisies puis réessayez.'
            : 'Impossible de créer le compte pour le moment. Réessayez plus tard.');
      },
    });
  }
}