import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { CreationPharmacien } from '../partage/creation-pharmacien';
import { EntetePage } from '../partage/entete-page';
import { Fenetre } from '../partage/fenetre';
import { charger, messageErreur } from '../services/chargement';
import { nomRole } from '../services/formats';
import { simplifier } from '../services/medicament.service';
import { environment } from '../../environments/environment';

const ROLES = ['PATIENT', 'PHARMACIEN', 'RESPONSABLE_PHARMACIE', 'FOURNISSEUR', 'ADMIN'] as const;
type RoleUtilisateur = (typeof ROLES)[number];

interface UtilisateurAdministrateur {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string | null;
  role: RoleUtilisateur;
}

interface FormulaireModification {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  role: RoleUtilisateur;
}

interface ReservationUtilisateur {
  statut: string;
}

@Component({
  selector: 'app-utilisateurs-administrateur',
  imports: [Attente, Avis, CreationPharmacien, EntetePage, Fenetre, FormsModule],
  template: `
    <app-entete-page titre="Utilisateurs" sousTitre="Comptes enregistrés sur MedLinks">
      <button class="btn" type="button" (click)="creation.set(true)">Créer un compte pharmacien</button>
    </app-entete-page>
    @if (creation()) {<app-creation-pharmacien (ferme)="creation.set(false); utilisateurs.relancer()" />}
    @if (erreurAction() && !enModification()) {
      <p class="erreur-action" role="alert">{{ erreurAction() }}</p>
    }
    @if (messageAction()) {
      <p class="reussite" role="status">{{ messageAction() }}</p>
    }

    @if (utilisateurs.donnees(); as liste) {
      <div class="formulaire filtres">
        <label class="champ">Rechercher<input name="recherche" type="search" placeholder="Nom, e-mail ou téléphone" [ngModel]="texte()" (ngModelChange)="texte.set($event)" /></label>
        <label class="champ">Rôle
          <select name="filtre" [ngModel]="role()" (ngModelChange)="role.set($event)">
            <option value="">Tous les rôles</option>
            @for (r of roles; track r) {<option [value]="r">{{ nomRole(r) }}</option>}
          </select>
        </label>
        <span class="gris" role="status">{{ visibles().length }} sur {{ liste.length }}</span>
      </div>
      <div class="defile">
        <table class="tableau">
          <thead>
            <tr>
              <th scope="col">Prénom</th>
              <th scope="col">Nom</th>
              <th scope="col">E-mail</th>
              <th scope="col">Téléphone</th>
              <th scope="col">Rôle</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (u of visibles(); track u.id) {
              <tr>
                <td data-titre="Prénom">{{ u.prenom }}</td>
                <td data-titre="Nom">{{ u.nom }}</td>
                <td data-titre="E-mail">{{ u.email }}</td>
                <td data-titre="Téléphone">{{ u.telephone || '—' }}</td>
                <td data-titre="Rôle">{{ nomRole(u.role) }}</td>
                <td>
                  <div class="actions">
                    <button class="btn clair icone-action" type="button" (click)="ouvrirModification(u)" [disabled]="envoi()" [attr.aria-label]="'Modifier ' + u.prenom + ' ' + u.nom" title="Modifier">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L20 7.5 16.5 4 4 16.5Z" /><path d="m14.8 5.7 3.5 3.5" /></svg>
                    </button>
                    <button class="btn danger-clair icone-action" type="button" (click)="demanderSuppression(u)" [disabled]="envoi()" [attr.aria-label]="'Supprimer ' + u.prenom + ' ' + u.nom" title="Supprimer">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" /></svg>
                    </button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="vide">{{ liste.length ? 'Aucun compte ne correspond.' : 'Aucun utilisateur enregistré.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (utilisateurs.erreur()) {
      <app-avis titre="Utilisateurs indisponibles" [texte]="utilisateurs.erreur()">
        <button class="btn danger" type="button" (click)="utilisateurs.relancer()">Réessayer</button>
      </app-avis>
    } @else {
      <app-attente titre="Chargement des utilisateurs" />
    }

    @if (enModification(); as utilisateur) {
      <app-fenetre [titre]="'Modifier ' + utilisateur.prenom + ' ' + utilisateur.nom" (ferme)="fermerModification()">
        <form class="formulaire-utilisateur" (ngSubmit)="modifier()">
          <label class="champ">Prénom
            <input name="prenom" autocomplete="given-name" [(ngModel)]="formulaire.prenom" required />
          </label>
          <label class="champ">Nom
            <input name="nom" autocomplete="family-name" [(ngModel)]="formulaire.nom" required />
          </label>
          <label class="champ">E-mail
            <input name="email" type="email" autocomplete="email" [(ngModel)]="formulaire.email" required />
          </label>
          <label class="champ">Téléphone
            <input name="telephone" type="tel" autocomplete="tel" [(ngModel)]="formulaire.telephone" required />
          </label>
          <label class="champ">Rôle
            <select name="role" [(ngModel)]="formulaire.role" required>
              @for (role of roles; track role) {
                <option [value]="role">{{ nomRole(role) }}</option>
              }
            </select>
          </label>
          @if (erreurAction()) {
            <p class="erreur-action" role="alert">{{ erreurAction() }}</p>
          }
          <div class="actions-fenetre">
            <button class="btn clair" type="button" (click)="fermerModification()" [disabled]="envoi()">Annuler</button>
            <button class="btn" type="submit" [disabled]="envoi()">Enregistrer</button>
          </div>
        </form>
      </app-fenetre>
    }

    @if (suppression(); as utilisateur) {
      <app-fenetre [titre]="'Supprimer ' + utilisateur.prenom + ' ' + utilisateur.nom + ' ?'" (ferme)="fermerSuppression()">
        <p>Cette action supprimera définitivement ce compte.</p>
        @if (verificationReservations(); as verification) {
          <section class="verification-reservations" aria-live="polite">
            @if (verification.statut === 'en_cours') {
              <p role="status">Vérification en cours...</p>
            } @else if (verification.statut === 'reponse' && verification.nombre === 0) {
              <p class="verification-reussite" role="status">✓ Aucune réservation en cours. La suppression est autorisée.</p>
            } @else if (verification.statut === 'reponse') {
              <p class="verification-erreur" role="alert">✗ {{ verification.nombre }} réservation{{ verification.nombre === 1 ? '' : 's' }} en cours. La suppression est impossible.</p>
            } @else {
              <p class="verification-erreur" role="alert">Le service de réservation ne répond pas.</p>
            }
          </section>
        }
        @if (erreurAction()) {
          <p class="erreur-action" role="alert">{{ erreurAction() }}</p>
        }
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="fermerSuppression()" [disabled]="envoi()">Annuler</button>
          <button class="btn danger" type="button" (click)="supprimer(utilisateur)" [disabled]="envoi() || !verificationReservations() || verificationReservations()?.statut !== 'reponse' || (verificationReservations()?.nombre ?? 0) > 0">Supprimer</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `
    .filtres { margin-bottom: 16px; }
    .filtres .champ { max-width: 340px; }
    .filtres .gris { padding-bottom: 12px; }
    .actions { display: flex; gap: 8px; }
    .icone-action { width: 44px; min-width: 44px; padding: 0; }
    .icone-action svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .formulaire-utilisateur { display: grid; gap: 14px; }
    .erreur-action { margin: 0 0 16px; color: var(--rouge); font-weight: 700; }
    .verification-reservations { margin: 16px 0; padding: 16px; border: 1px solid var(--gris); border-radius: 16px; background: var(--pate); }
    .verification-reservations p { margin: 0; font-weight: 700; }
    .verification-reussite { color: #0a5637; }
    .verification-erreur { color: var(--rouge); }
  `,
})
export class UtilisateursAdministrateur {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/user/api/users`;
  protected readonly roles = ROLES;
  protected readonly utilisateurs = charger(() => this.http.get<UtilisateurAdministrateur[]>(this.url));
  protected readonly nomRole = nomRole;
  protected readonly creation = signal(false);
  protected readonly texte = signal('');
  protected readonly role = signal('');
  protected readonly visibles = computed(() => {
    const t = simplifier(this.texte());
    return (this.utilisateurs.donnees() ?? []).filter((u) => (!this.role() || u.role === this.role())
      && simplifier(`${u.prenom} ${u.nom} ${u.email} ${u.telephone ?? ''}`).includes(t));
  });
  protected readonly enModification = signal<UtilisateurAdministrateur | null>(null);
  protected readonly suppression = signal<UtilisateurAdministrateur | null>(null);
  protected readonly envoi = signal(false);
  protected readonly erreurAction = signal('');
  protected readonly messageAction = signal('');
  protected readonly verificationReservations = signal<{
    url: string;
    statut: 'en_cours' | 'reponse' | 'erreur';
    nombre?: number;
    erreur?: string;
  } | null>(null);
  private verificationAbonnement: Subscription | undefined;
  private sequenceVerification = 0;
  protected formulaire: FormulaireModification = {
    id: 0,
    prenom: '',
    nom: '',
    email: '',
    telephone: '',
    role: 'PATIENT',
  };

  protected ouvrirModification(utilisateur: UtilisateurAdministrateur): void {
    this.erreurAction.set('');
    this.formulaire = {
      id: utilisateur.id,
      prenom: utilisateur.prenom,
      nom: utilisateur.nom,
      email: utilisateur.email,
      telephone: utilisateur.telephone ?? '',
      role: utilisateur.role,
    };
    this.enModification.set(utilisateur);
  }

  protected fermerModification(): void {
    if (this.envoi()) return;
    this.enModification.set(null);
    this.erreurAction.set('');
  }

  protected modifier(): void {
    const { role, ...details } = this.formulaire;
    const roleInitial = this.enModification()?.role;
    this.commencerAction();
    this.http.put<void>(this.url, details).subscribe({
      next: () => {
        if (role === roleInitial) {
          this.enModification.set(null);
          this.finirAction();
          return;
        }
        const url = `${this.url}/${this.formulaire.id}/role?role=${encodeURIComponent(role)}`;
        this.http.put<void>(url, null).subscribe({
          next: () => {
            this.enModification.set(null);
            this.finirAction();
          },
          error: (e: unknown) => this.echecAction(e),
        });
      },
      error: (e: unknown) => this.echecAction(e),
    });
  }

  protected demanderSuppression(utilisateur: UtilisateurAdministrateur): void {
    this.annulerVerification();
    this.erreurAction.set('');
    this.messageAction.set('');
    this.suppression.set(utilisateur);
    this.verifierReservations(utilisateur);
  }

  protected fermerSuppression(): void {
    if (this.envoi()) return;
    this.annulerVerification();
    this.suppression.set(null);
    this.erreurAction.set('');
  }

  protected supprimer(utilisateur: UtilisateurAdministrateur): void {
    const verification = this.verificationReservations();
    if (this.suppression()?.id !== utilisateur.id || verification?.statut !== 'reponse' || (verification.nombre ?? 0) > 0) return;
    this.commencerAction();
    this.http.delete<void>(`${this.url}/${utilisateur.id}`).subscribe({
      next: () => {
        this.annulerVerification();
        this.suppression.set(null);
        this.erreurAction.set('');
        this.messageAction.set(`Compte de ${utilisateur.prenom} ${utilisateur.nom} supprimé`);
        this.finirAction();
      },
      error: (e: unknown) => this.echecAction(e),
    });
  }

  private commencerAction(): void {
    this.erreurAction.set('');
    this.envoi.set(true);
  }

  private finirAction(): void {
    this.envoi.set(false);
    this.utilisateurs.relancer();
  }

  private echecAction(e: unknown): void {
    this.envoi.set(false);
    this.erreurAction.set(messageErreur(e));
    this.utilisateurs.relancer();
  }

  private verifierReservations(utilisateur: UtilisateurAdministrateur): void {
    const url = `${environment.apiUrl}/reservation-service/api/reservations?userId=${utilisateur.id}`;
    const sequence = ++this.sequenceVerification;
    this.verificationReservations.set({ url, statut: 'en_cours' });
    this.verificationAbonnement = this.http.get<ReservationUtilisateur[]>(url).subscribe({
      next: (reservations) => {
        if (!this.verificationCourante(utilisateur.id, sequence)) return;
        const nombre = reservations.filter((r) => r.statut === 'EN_ATTENTE' || r.statut === 'CONFIRMEE').length;
        this.verificationReservations.set({ url, statut: 'reponse', nombre });
        this.verificationAbonnement = undefined;
      },
      error: (e: unknown) => {
        if (!this.verificationCourante(utilisateur.id, sequence)) return;
        this.verificationReservations.set({ url, statut: 'erreur', erreur: messageErreur(e) });
        this.verificationAbonnement = undefined;
      },
    });
  }

  private verificationCourante(utilisateurId: number, sequence: number): boolean {
    return this.suppression()?.id === utilisateurId && this.sequenceVerification === sequence;
  }

  private annulerVerification(): void {
    this.sequenceVerification++;
    this.verificationAbonnement?.unsubscribe();
    this.verificationAbonnement = undefined;
    this.verificationReservations.set(null);
  }
}
