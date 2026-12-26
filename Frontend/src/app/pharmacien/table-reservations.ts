import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Reservation } from '../modeles';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { DetailReservation } from '../partage/detail-reservation';
import { Fenetre } from '../partage/fenetre';
import { FenetreMotif } from '../partage/fenetre-motif';
import { Jauge } from '../partage/jauge';
import { messageErreur } from '../services/chargement';
import { finReservation, jourHeure, tempsRestant } from '../services/formats';
import { Groupe, regrouper } from '../services/groupes';
import { MedicamentService } from '../services/medicament.service';
import { ReservationService } from '../services/reservation.service';

/** Réservations d'une pharmacie, un panier par ligne : confirmation, refus, remise au client et annulation. */
@Component({
  selector: 'app-table-reservations',
  imports: [Avis, Badge, DetailReservation, Fenetre, FenetreMotif, Jauge],
  template: `
    @if (erreur() && !aRefuser() && !aRemettre()) {<app-avis titre="Décision non enregistrée" [texte]="erreur()" />}
    <div class="defile">
      <table class="tableau">
        <thead>
          <tr><th scope="col">Client</th><th scope="col">Médicaments</th><th scope="col">{{ attente() ? 'Répondre avant' : 'État' }}</th><th scope="col">Action</th></tr>
        </thead>
        <tbody>
          @for (g of groupes(); track g.cle) {
            <tr>
              <th scope="row" class="client">
                {{ nomClient(g.premiere) }}<span>{{ g.code }}</span>
              </th>
              <td class="medicaments" data-titre="Médicaments">
                <strong>{{ g.lignes.length }} médicament{{ g.lignes.length > 1 ? 's' : '' }}</strong>
                <button class="btn clair" type="button" (click)="aVoir.set(g.premiere.panier)" [attr.aria-label]="'Voir la réservation ' + g.code">Voir la réservation</button>
              </td>
              @if (g.statut === 'EN_ATTENTE') {
                @let reste = tempsRestant(g.premiere);
                <td data-titre="Répondre avant">
                  <strong class="heure">{{ jourHeure(g.premiere.dateExpiration) }}</strong>
                  @if (reste) {<app-jauge [valeur]="reste" [ton]="reste < 33 ? 'attention' : ''" [libelle]="'Temps restant : ' + reste + ' %'" />} @else {<small class="retard">En retard, le client attend</small>}
                </td>
                <td class="action">
                  <div class="boutons">
                    <button class="btn" type="button" [disabled]="!pret(g) || envoi()" (click)="envoyer(service.confirmer(g.code))" [attr.aria-label]="'Confirmer ' + g.code">{{ g.lignes.length > 1 ? 'Tout confirmer' : 'Confirmer' }}</button>
                    <button class="btn danger-clair" type="button" [disabled]="envoi()" (click)="ouvrirRefus(g)" [attr.aria-label]="'Refuser ' + g.code">{{ g.lignes.length > 1 ? 'Tout refuser' : 'Refuser' }}</button>
                  </div>
                  @if (!pret(g)) {<small role="status">Confirmation en cours…</small>}
                </td>
              } @else {
                <td data-titre="État"><app-badge [nom]="g.statut" />@if (g.statut === 'CONFIRMEE' && g.premiere.dateLimiteRetrait; as limite) {<small>Date limite : {{ jourHeure(limite) }}</small>}</td>
                <td class="action">
                  @if (g.statut === 'CONFIRMEE') {
                    <div class="boutons">
                      <button class="btn" type="button" [disabled]="envoi()" (click)="ouvrirRemise(g)" [attr.aria-label]="'Remettre ' + g.code + ' au client'">Remis au client</button>
                      <button class="btn danger-clair" type="button" [disabled]="envoi()" (click)="ouvrirRefus(g)" [attr.aria-label]="'Annuler ' + g.code">Annuler</button>
                    </div>
                  } @else {{{ finReservation(g.premiere) }}}
                </td>
              }
            </tr>
          } @empty {
            <tr><td colspan="4" class="vide">{{ vide() }}</td></tr>
          }
        </tbody>
      </table>
    </div>

    @if (lignesVues().length) {
      <app-detail-reservation [lignes]="lignesVues()" [client]="nomClient(lignesVues()[0])" [refusable]="!envoi()" (refuser)="refuserLigne($event)" (ferme)="aVoir.set(undefined)" />
    }
    @if (aRemettre(); as g) {
      <app-fenetre [titre]="'Boîtes remises pour ' + g.code + ' ?'" (ferme)="aRemettre.set(undefined)">
        <p>Client : <strong>{{ nomClient(g.premiere) }}</strong></p>
        <ul>@for (r of g.lignes; track r.id) {<li>{{ detail(r) }}{{ medicaments.get(r.medicamentId).surOrdonnance ? ', sur ordonnance' : '' }}</li>}</ul>
        <p>Vérifiez le code du client{{ surOrdonnance(g) ? ' et son ordonnance' : '' }}. La réservation sera terminée.</p>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="aRemettre.set(undefined)">Pas encore</button>
          <button class="btn" type="button" [disabled]="envoi()" (click)="envoyer(service.remettre(g.code))">Remis au client</button>
        </div>
      </app-fenetre>
    }
    @if (aRefuser(); as c) {
      @let refus = c.groupe.statut === 'EN_ATTENTE';
      <app-fenetre-motif
        [titre]="c.ligne ? 'Refuser ' + medicaments.libelle(c.ligne.medicamentId) + ' ?' : (refus ? 'Refuser' : 'Annuler') + ' la réservation ' + c.groupe.code + ' ?'"
        [explication]="nomClient(c.groupe.premiere) + ' : ' + contenu(c) + (refus ? '. Le client lit votre motif.' : '. Les boîtes reviennent en stock et le client lit votre motif.') + (c.ligne ? ' Les autres médicaments restent en attente.' : '')"
        [libelle]="refus ? 'Motif du refus' : 'Motif, par exemple : le client a appelé'" [action]="refus ? 'Refuser' : 'Annuler la réservation'" [erreur]="erreur()" [envoi]="envoi()"
        (confirme)="refuser(c, $event)" (ferme)="aRefuser.set(undefined); erreur.set('')" />
    }
  `,
  styles: `
    .client { overflow-wrap: anywhere; }
    .heure { display: block; margin-bottom: 6px; }
    .action { width: 176px; }
    .boutons { display: grid; gap: 8px; }
    .boutons .btn, .medicaments .btn { min-height: 40px; padding: 0 14px; font-size: 15px; }
    .medicaments strong { display: block; margin-bottom: 8px; color: var(--nuit); }
    small { display: block; margin-top: 4px; color: var(--gris); }
    .retard { color: var(--rouge); font-weight: 700; }
    .action { overflow-wrap: anywhere; }
    @container (max-width: 699px) {
      .action { width: auto; }
      .medicaments strong { margin: 0; }
      .boutons { flex: 1 1 100%; }
    }
    app-avis { margin-bottom: 16px; }
    ul { margin: 0; padding-left: 20px; }
  `,
})
export class TableReservations {
  readonly reservations = input.required<Reservation[]>();
  /** Liste complète, quand `reservations` est filtrée : le détail montre tout le panier. */
  readonly toutes = input<Reservation[]>();
  readonly vide = input('Aucune réservation.');
  readonly change = output<void>();

  protected readonly service = inject(ReservationService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly jourHeure = jourHeure;
  protected readonly finReservation = finReservation;
  protected readonly tempsRestant = tempsRestant;
  protected readonly groupes = computed(() => regrouper(this.reservations()));
  protected readonly attente = computed(() => this.reservations().every((r) => r.statut === 'EN_ATTENTE'));
  /** Panier ouvert dans la fenêtre de détail. */
  protected readonly aVoir = signal<string | undefined>(undefined);
  /** Toutes ses lignes, même si le pharmacien n'a pas répondu pareil à chacune. */
  protected readonly lignesVues = computed(() => (this.toutes() ?? this.reservations()).filter((r) => r.panier === this.aVoir()));

  /** À refuser si elle est en attente, à annuler si elle est confirmée ; `ligne` pour un seul médicament. */
  protected readonly aRefuser = signal<{ groupe: Groupe; ligne?: Reservation } | undefined>(undefined);
  protected readonly aRemettre = signal<Groupe | undefined>(undefined);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  private relecture?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.relecture));
  }

  protected pret(g: Groupe): boolean {
    return !g.lignes.some((r) => r.confirmationEnCours);
  }

  protected surOrdonnance(g: Groupe): boolean {
    return g.lignes.some((r) => this.medicaments.get(r.medicamentId).surOrdonnance);
  }

  protected nomClient(r: Reservation): string {
    return r.nomClient || `Client n° ${r.userId}`;
  }

  protected detail(r: Reservation): string {
    return `${this.medicaments.libelle(r.medicamentId)}, ${this.medicaments.quantite(r.medicamentId, r.quantite)}`;
  }

  protected contenu(c: { groupe: Groupe; ligne?: Reservation }): string {
    return (c.ligne ? [c.ligne] : c.groupe.lignes).map((r) => this.detail(r)).join(' ; ');
  }

  protected ouvrirRefus(groupe: Groupe, ligne?: Reservation): void {
    this.erreur.set('');
    this.aRefuser.set({ groupe, ligne });
  }

  /** Depuis le détail, qui reste ouvert dessous et montre ensuite la réponse. */
  protected refuserLigne(ligne: Reservation): void {
    const groupe = regrouper(this.lignesVues()).find((g) => g.lignes.some((r) => r.id === ligne.id));
    if (groupe) this.ouvrirRefus(groupe, ligne);
  }

  protected ouvrirRemise(g: Groupe): void {
    this.erreur.set('');
    this.aRemettre.set(g);
  }

  protected refuser({ groupe, ligne }: { groupe: Groupe; ligne?: Reservation }, motif: string): void {
    this.envoyer(ligne ? this.service.refuserLigne(ligne.id, motif)
      : groupe.statut === 'EN_ATTENTE' ? this.service.refuser(groupe.code, motif)
        : this.service.annulerParPharmacie(groupe.code, motif));
  }

  protected envoyer(requete: Observable<unknown>): void {
    this.envoi.set(true);
    this.erreur.set('');
    requete.subscribe({
      next: () => {
        this.envoi.set(false);
        this.aRefuser.set(undefined);
        this.aRemettre.set(undefined);
        this.change.emit();
        // après une confirmation, le stock est mis de côté juste après la réponse
        this.relecture = setTimeout(() => this.change.emit(), 1500);
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(this.medicaments.nommer(messageErreur(e)));
        this.change.emit();
      },
    });
  }
}
