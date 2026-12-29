import { AnnonceValidation } from '../fournisseur/annonce-validation';
import { FournisseurService } from '../fournisseur/fournisseur.service';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, RoleCompte } from '../auth.service';
import { Logo } from '../partage/logo';
import { allerALaFaute, EMAIL, MOT_DE_PASSE_MIN, NOM, TELEPHONE } from '../partage/saisie';
import { SceneGelule } from '../partage/scene-gelule';
import { messageErreur } from '../services/chargement';

@Component({
  selector: 'app-connexion',
  imports: [FormsModule, Logo, RouterLink, SceneGelule],
  template: `
    <main class="page-connexion">
      <section class="experience" aria-label="Connexion et création de compte MedLinks">
        <div class="presentation">
          <app-logo />
          <h1>Bienvenue chez MedLinks</h1>
          <p>Votre santé et vos pharmacies, plus proches de vous.</p>
          <app-scene-gelule />
        </div>

        <form (ngSubmit)="soumettre()">
          @if (inscription()) {
            <h2>Créer votre compte</h2>
            <p class="sous-titre">Rejoignez MedLinks pour trouver les pharmacies près de vous.</p>

            <label class="champ">Nom
              <input name="nom" autocomplete="family-name" [(ngModel)]="nom" [attr.aria-invalid]="!!visibles()['nom']" />
              @if (visibles()['nom']; as f) {<span class="faute">{{ f }}</span>}
            </label>
            <label class="champ">Prénom
              <input name="prenom" autocomplete="given-name" [(ngModel)]="prenom" [attr.aria-invalid]="!!visibles()['prenom']" />
              @if (visibles()['prenom']; as f) {<span class="faute">{{ f }}</span>}
            </label>
            <label class="champ">Adresse e-mail
              <input name="email" type="email" autocomplete="email" [(ngModel)]="email" [attr.aria-invalid]="!!visibles()['email']" />
              @if (visibles()['email']; as f) {<span class="faute">{{ f }}</span>}
            </label>
            <label class="champ">Téléphone
              <input name="telephone" type="tel" autocomplete="tel" [(ngModel)]="telephone" [attr.aria-invalid]="!!visibles()['telephone']" />
              @if (visibles()['telephone']; as f) {<span class="faute">{{ f }}</span>}
            </label>
            <label class="champ">Mot de passe (8 caractères au moins)
              <input name="motDePasse" type="password" autocomplete="new-password" [(ngModel)]="motDePasse" [attr.aria-invalid]="!!visibles()['motDePasse']" />
              @if (visibles()['motDePasse']; as f) {<span class="faute">{{ f }}</span>}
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
              <input name="email" type="email" autocomplete="email" [(ngModel)]="email" [attr.aria-invalid]="!!visibles()['email']" />
              @if (visibles()['email']; as f) {<span class="faute">{{ f }}</span>}
            </label>

            <button class="btn large" type="submit" [disabled]="envoi()">
              {{ envoi() ? 'Envoi en cours…' : 'Envoyer les instructions' }}
            </button>
            <p class="alternative">
              <button class="lien" type="button" (click)="retourConnexion()" [disabled]="envoi()">Retour à la connexion</button>
            </p>
          } @else {
            <h2>Connexion</h2>
            <p class="sous-titre">{{ retour ? 'Connectez-vous pour continuer.' : 'Connectez-vous à votre compte MedLinks.' }}</p>

            <label class="champ">Adresse e-mail
              <input name="email" type="email" autocomplete="email" [(ngModel)]="email" [attr.aria-invalid]="!!visibles()['email']" />
              @if (visibles()['email']; as f) {<span class="faute">{{ f }}</span>}
            </label>
            <label class="champ">Mot de passe
              <input name="motDePasse" type="password" autocomplete="current-password" [(ngModel)]="motDePasse" [attr.aria-invalid]="!!visibles()['motDePasse']" />
              @if (visibles()['motDePasse']; as f) {<span class="faute">{{ f }}</span>}
            </label>

            <button class="lien lien-oublie" type="button" (click)="ouvrirMotDePasseOublie()">
              Mot de passe oublié ?
            </button>
            <button class="btn large" type="submit" [disabled]="envoi()">{{ envoi() ? 'Connexion…' : 'Se connecter' }}</button>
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
          @if (!motDePasseOublie()) {
            <a class="btn clair large visiteur" routerLink="/">Continuer en tant que visiteur</a>
          }
        </form>
      </section>
    </main>
  `,
  styles: `
    .page-connexion { min-height: 100dvh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; }
    .experience { width: min(1120px, 100%); box-sizing: border-box; padding: clamp(20px, 4vw, 48px); display: flex; align-items: center; gap: 32px; border-radius: 48px; background: #cfeefa; box-shadow: var(--relief); }
    .presentation { flex: 1 1 0; min-width: 0; }
    .presentation h1 { margin: 22px 0 0; font-size: clamp(36px, 4.5vw, 58px); line-height: 1.05; }
    .presentation > p { margin: 14px 0 0; font-size: 19px; color: var(--nuit); }
    app-scene-gelule { display: block; margin-top: 8px; }
    form { flex: 1 1 0; min-width: 0; box-sizing: border-box; display: grid; gap: 16px; padding: clamp(22px, 3vw, 36px); border-radius: 36px; background: var(--pate); box-shadow: var(--relief); }
    h2 { margin: 0; font-size: 32px; }
    .sous-titre { margin: -10px 0 2px; color: var(--gris); }
    .alternative { margin: 0; text-align: center; }
    .alternative .lien { display: inline; min-height: unset; }
    .visiteur { box-sizing: border-box; }
    .lien-oublie { justify-self: end; min-height: unset; }
    .erreur, .confirmation { margin: 0; text-align: center; font-weight: 700; }
    .erreur { color: var(--rouge); }
    .confirmation { color: #17613d; }
    @media (max-width: 760px) {
      .page-connexion { padding: 12px; }
      .experience { border-radius: 34px; }
      .experience { flex-direction: column; align-items: stretch; }
      .presentation, form { flex: 1 1 auto; width: 100%; }
      app-scene-gelule { display: none; }
      .presentation h1 { margin-top: 14px; font-size: 30px; }
    }
  `,
})
export class Connexion {
  private readonly fournisseurs = inject(FournisseurService);
  private readonly annonce = inject(AnnonceValidation);
  private auth = inject(AuthService);
  private router = inject(Router);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Page demandée avant la connexion ; seulement une page de ce site. */
  protected readonly retour = lireRetour(inject(ActivatedRoute).snapshot.queryParamMap.get('retour'));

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
  private readonly tente = signal(false);
  /** Fautes vues par le serveur, jusqu'au prochain envoi. */
  private readonly refusees = signal<Record<string, string>>({});

  /** Rien avant le premier envoi ; ensuite les fautes suivent la saisie. */
  protected visibles(): Record<string, string | undefined> {
    return this.tente() ? { ...this.refusees(), ...this.fautes() } : {};
  }

  private fautes(): Record<string, string> {
    const f: Record<string, string> = {};
    if (!EMAIL.test(this.email.trim())) f['email'] = 'Écrivez un e-mail complet, par exemple nom@exemple.tn.';
    if (this.motDePasseOublie()) return f;
    if (!this.motDePasse) f['motDePasse'] = 'Écrivez votre mot de passe.';
    if (!this.inscription()) return f;
    if (this.motDePasse.length < MOT_DE_PASSE_MIN) f['motDePasse'] = `Il faut ${MOT_DE_PASSE_MIN} caractères au moins.`;
    if (!this.nom.trim()) f['nom'] = 'Écrivez votre nom.';
    else if (!NOM.test(this.nom.trim())) f['nom'] = 'Utilisez seulement des lettres.';
    if (!this.prenom.trim()) f['prenom'] = 'Écrivez votre prénom.';
    else if (!NOM.test(this.prenom.trim())) f['prenom'] = 'Utilisez seulement des lettres.';
    if (!TELEPHONE.test(this.telephone.trim())) f['telephone'] = 'Il faut 8 chiffres, par exemple 20 000 000.';
    return f;
  }

  soumettre(): void {
    if (this.envoi()) return;
    this.refusees.set({});
    this.tente.set(true);
    if (Object.keys(this.fautes()).length) {
      this.erreur.set('');
      this.confirmation.set('');
      allerALaFaute(this.hote.nativeElement);
      return;
    }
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
    this.tente.set(false);
    this.erreur.set('');
    this.confirmation.set('');
  }

  ouvrirMotDePasseOublie(): void {
    this.inscription.set(false);
    this.motDePasseOublie.set(true);
    this.tente.set(false);
    this.erreur.set('');
    this.confirmation.set('');
  }

  retourConnexion(): void {
    if (this.envoi()) return;
    this.motDePasseOublie.set(false);
    this.tente.set(false);
    this.erreur.set('');
    this.confirmation.set('');
  }

  private envoyerInstructionsReinitialisation(): void {
    this.erreur.set('');
    this.confirmation.set('');
    this.envoi.set(true);
    this.auth.demanderReinitialisationMotDePasse(this.email.trim()).subscribe({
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
    this.envoi.set(true);
    this.auth.login(this.email.trim(), this.motDePasse).subscribe({
      next: (r) => {
        const role = r.utilisateur.role;
        const page = role === 'ADMIN' ? '/administrateur' : role === 'PHARMACIEN' ? '/pharmacien' : '/';
        if (role === 'FOURNISSEUR' && !this.retour) this.ouvrirFournisseur();
        else this.router.navigateByUrl(this.retour || page);
      },
      error: (e) => {
        this.envoi.set(false);
        this.erreur.set(e.status === 401 ? 'E-mail ou mot de passe incorrect.' : 'La connexion ne répond pas. Réessayez dans quelques minutes.');
      },
    });
  }

  /** Profil validé : accueil ; absent ou pas encore validé : l'écran fournisseur. */
  private ouvrirFournisseur(): void {
    this.fournisseurs.monProfil().subscribe({
      next: (fiche) => {
        if (fiche) this.annonce.examiner(fiche);
        this.router.navigateByUrl(fiche?.statut === 'VALIDE' ? '/' : '/fournisseur');
      },
      error: () => this.router.navigateByUrl('/fournisseur'),
    });
  }

  private creerCompte(): void {
    this.erreur.set('');
    this.confirmation.set('');
    this.envoi.set(true);
    this.auth.creerCompte({
      nom: this.nom.trim(),
      prenom: this.prenom.trim(),
      email: this.email.trim(),
      motDePasse: this.motDePasse,
      telephone: this.telephone.trim(),
      role: this.role,
    }).subscribe({
      next: () => {
        this.envoi.set(false);
        this.changerMode(false);
        this.confirmation.set('Votre compte a été créé. Vous pouvez maintenant vous connecter.');
      },
      error: (e: { status?: number }) => {
        this.envoi.set(false);
        const champs = (e as { error?: { champs?: Record<string, string> } }).error?.champs;
        this.refusees.set(e.status === 409 ? { email: 'Un compte existe déjà avec cet e-mail. Connectez-vous ou utilisez une autre adresse.' } : champs ?? {});
        if (Object.keys(this.refusees()).length) allerALaFaute(this.hote.nativeElement);
        else this.erreur.set(messageErreur(e));
      },
    });
  }
}

function lireRetour(adresse: string | null): string {
  return adresse && /^\/(?![/\\])/.test(adresse) && !adresse.startsWith('/connexion') ? adresse : '';
}