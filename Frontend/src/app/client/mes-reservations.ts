import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Bandeau } from '../partage/bandeau';
import { Dessin } from '../partage/dessin';
import { Fenetre } from '../partage/fenetre';
import { Icone } from '../partage/icone';
import { Jauge } from '../partage/jauge';
import { Ticket } from '../partage/ticket';
import { charger, messageErreur } from '../services/chargement';
import { finReservation, horaires, itineraire, jourHeure, tempsRestant } from '../services/formats';
import { Groupe, regrouper } from '../services/groupes';
import { MedicamentService } from '../services/medicament.service';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

@Component({
  selector: 'app-mes-reservations',
  imports: [Attente, Avis, Badge, Bandeau, Dessin, Fenetre, Icone, Jauge, RouterLink, Ticket],
  template: `
    <app-bandeau titre="Mes réservations" [sousTitre]="resume()" />
    <div class="cadre page pile">
      @if (reservations.donnees(); as toutes) {
        @if (toutes.length) {
          <a class="btn nouvelle" routerLink="/medicaments"><app-icone nom="plus" />Nouvelle réservation</a>
        }
        @if (aRetirer().length) {
          <section>
            <h2 class="titre-section">Montrez ce code au pharmacien pour recevoir votre médicament</h2>
            <div class="coupons">
              @for (g of aRetirer(); track g.cle) {
                @let limite = g.premiere.dateLimiteRetrait;
                <app-ticket class="petit" [code]="g.code" [medicament]="titre(g)" [detail]="detail(g)" [etat]="limite ? 'Date limite : ' + jourHeure(limite) : 'Confirmée par le pharmacien'">
                  <div infos class="infos">
                    @if (g.lignes.length > 1) {
                      <ul class="sans-puces">@for (r of g.lignes; track r.id) {<li><a [routerLink]="['/medicaments', r.medicamentId]">{{ medicaments.libelle(r.medicamentId) }}</a>, {{ medicaments.quantite(r.medicamentId, r.quantite) }}</li>}</ul>
                    } @else {
                      <a [routerLink]="['/medicaments', g.premiere.medicamentId]">Voir la description du médicament</a>
                    }
                    @if (lieux().get(g.pharmacieId); as p) {
                      <div>{{ p.ouverte ? 'Ouverte' : 'Fermée' }} en ce moment, {{ horaires(p) }}</div>
                      @if (p.telephone) {<div>Tél. <a [href]="'tel:' + p.telephone">{{ p.telephone }}</a></div>}
                    }
                    @if (surOrdonnance(g)) {<strong>Apportez votre ordonnance</strong>}
                  </div>
                  @if (lieux().get(g.pharmacieId); as p) {
                    <a class="btn nuit" target="_blank" rel="noopener" [href]="itineraire(p)" [attr.aria-label]="'Itinéraire vers ' + p.nom + ' dans Google Maps'"><app-icone nom="route" />Itinéraire</a>
                  }
                  <button class="btn sombre" type="button" (click)="demanderAnnulation(g)" [attr.aria-label]="'Annuler ' + g.code">Annuler</button>
                </app-ticket>
              }
            </div>
          </section>
        }
        @if (enAttente().length) {
          <section>
            <h2 class="titre-section">En attente du pharmacien</h2>
            <p class="gris regle">Vous pouvez demander le même médicament à plusieurs pharmacies. La première qui confirme garde votre demande, les autres sont annulées toutes seules.</p>
            <ul class="sans-puces tickets">
              @for (g of enAttente(); track g.cle) {
                @let r = g.premiere;
                <li class="bloc attente monte">
                  <a [routerLink]="['/medicaments', r.medicamentId]" tabindex="-1" aria-hidden="true"><app-dessin [forme]="medicaments.get(r.medicamentId).dessin" [image]="medicaments.get(r.medicamentId).image" /></a>
                  <div class="produit"><strong>@if (g.lignes.length > 1) { {{ titre(g) }} } @else {<a class="fiche" [routerLink]="['/medicaments', r.medicamentId]">{{ titre(g) }}</a>}</strong><div>{{ detail(g) }}</div>@if (g.lignes.length > 1) {<div>@for (l of g.lignes; track l.id) {<a class="fiche" [routerLink]="['/medicaments', l.medicamentId]">{{ medicaments.libelle(l.medicamentId) }}, {{ medicaments.quantite(l.medicamentId, l.quantite) }}</a>{{ $last ? "" : " · " }} }</div>}</div>
                  <div class="delai">
                    @if (tempsRestant(r); as reste) {
                      <strong>Réponse attendue avant : {{ jourHeure(r.dateExpiration) }}</strong>
                      <app-jauge ton="longue" [valeur]="reste" [libelle]="'Temps restant : ' + reste + ' %'" />
                    } @else {
                      <strong>Le pharmacien n’a pas encore répondu</strong>
                      <div>Appelez-le, ou demandez aussi à une autre pharmacie.</div>
                    }
                    <div>Code {{ g.code }}</div>
                  </div>
                  <div class="rangee">
                    @if (g.lignes.length === 1) {<a class="btn clair" routerLink="/recherche" [queryParams]="{ q: medicaments.libelle(r.medicamentId) }"><app-icone nom="plus" />Autre pharmacie</a>}
                    <button class="btn danger-clair" type="button" (click)="demanderAnnulation(g)">Annuler la réservation</button>
                  </div>
                </li>
              }
            </ul>
          </section>
        }
        @if (passees().length) {
          <section>
            <h2 class="titre-section">Passées</h2>
            <ul class="sans-puces">
              @for (g of passees(); track g.cle) {
                @let r = g.premiere;
                <li class="passee">
                  <a [routerLink]="['/medicaments', r.medicamentId]" tabindex="-1" aria-hidden="true"><app-dessin [forme]="medicaments.get(r.medicamentId).dessin" [image]="medicaments.get(r.medicamentId).image" /></a>
                  <div class="produit"><strong>@if (g.lignes.length > 1) { {{ titre(g) }} } @else {<a class="fiche" [routerLink]="['/medicaments', r.medicamentId]">{{ titre(g) }}</a>}</strong><div class="gris">{{ detail(g) }}</div>@if (g.lignes.length > 1) {<div class="gris">@for (l of g.lignes; track l.id) {<a class="fiche" [routerLink]="['/medicaments', l.medicamentId]">{{ medicaments.libelle(l.medicamentId) }}, {{ medicaments.quantite(l.medicamentId, l.quantite) }}</a>{{ $last ? "" : " · " }} }</div>}</div>
                  <div class="delai"><app-badge [nom]="r.statut" /><div>{{ r.statut === 'ANNULEE' && !r.motifRefus ? 'Annulée par vous' : finReservation(r) }}</div></div>
                  <a class="lien" routerLink="/recherche" [queryParams]="g.lignes.length > 1 ? {} : { q: medicaments.libelle(r.medicamentId) }">{{ r.statut === 'REFUSEE' ? 'Chercher ailleurs' : 'Réserver à nouveau' }}</a>
                </li>
              }
            </ul>
          </section>
        }
        @if (!toutes.length) {
          <section>
            <h2 class="titre-section">Aucune réservation</h2>
            <p class="gris">Cherchez un médicament, puis réservez-le dans la pharmacie de votre choix.</p>
            <a class="btn" routerLink="/medicaments">Trouver un médicament</a>
          </section>
        }
      } @else if (reservations.erreur()) {
        <app-avis titre="Réservations indisponibles" [texte]="reservations.erreur()">
          <button class="btn danger" type="button" (click)="reservations.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Chargement de vos réservations" />
      }
    </div>

    @if (aAnnuler(); as g) {
      <app-fenetre titre="Annuler cette réservation ?" (ferme)="aAnnuler.set(undefined)">
        <p>{{ contenu(g) }}, {{ lieux().get(g.pharmacieId)?.nom }}. {{ g.lignes.length > 1 ? 'Tout le panier est annulé.' : '' }} La pharmacie sera prévenue.</p>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="aAnnuler.set(undefined)">Garder</button>
          <button class="btn danger" type="button" [disabled]="envoi()" (click)="annuler(g)">Annuler la réservation</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `
    .nouvelle { align-self: flex-start; }
    .regle { max-width: 760px; margin: -6px 0 16px; line-height: 1.5; }
    .tickets { display: grid; gap: 16px; }
    .coupons { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 480px), 1fr)); gap: 16px; }
    app-ticket .btn { min-height: 40px; padding: 0 14px; font-size: 15px; }
    .infos { margin-top: 4px; font-size: 14px; line-height: 1.45; }
    .infos a { color: inherit; font-weight: 700; }
    .infos ul { margin-bottom: 4px; font-weight: 700; }
    .sombre, .sombre:hover { background: #ffb9b5; box-shadow: var(--relief-couleur); color: var(--nuit); }
    .attente, .passee { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 32px; }
    .attente { padding: 22px 32px; --fond-dessin: #fff; }
    .passee { padding: 14px 24px; margin-bottom: 14px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); gap: 10px 24px; }
    .produit { flex: 2 1 220px; }
    .produit strong { font-size: 18px; color: var(--nuit); }
    .delai { flex: 1 1 220px; }
    .delai strong { display: block; margin-bottom: 8px; color: var(--nuit); }
    .delai > div { margin-top: 6px; font-size: 15px; overflow-wrap: anywhere; }
    .passee .lien { flex: 0 0 170px; }
  `,
})
export class MesReservations {
  private readonly auth = inject(AuthService);
  private readonly service = inject(ReservationService);
  private readonly pharmacies = inject(PharmacieService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly finReservation = finReservation;
  protected readonly jourHeure = jourHeure;
  protected readonly horaires = horaires;
  protected readonly itineraire = itineraire;
  protected readonly tempsRestant = tempsRestant;

  // relue toutes les 10 s : la décision du pharmacien s'affiche sans recharger la page
  protected readonly reservations = charger(() => (this.auth.profil() ? this.service.duClient() : undefined), 10_000);
  private readonly liste = charger(() => this.pharmacies.lister());
  protected readonly lieux = computed(() => new Map(this.liste.donnees()?.map((p) => [p.id, p])));

  private readonly groupes = computed(() => regrouper(this.reservations.donnees() ?? []));
  /** La plus urgente d'abord. */
  protected readonly aRetirer = computed(() =>
    this.groupes()
      .filter((g) => g.statut === 'CONFIRMEE')
      .sort((a, b) => (a.premiere.dateLimiteRetrait ?? '').localeCompare(b.premiere.dateLimiteRetrait ?? '')),
  );
  protected readonly enAttente = computed(() => this.groupes().filter((g) => g.statut === 'EN_ATTENTE'));
  protected readonly passees = computed(() => this.groupes().filter((g) => !['CONFIRMEE', 'EN_ATTENTE'].includes(g.statut)));
  protected readonly resume = computed(() =>
    this.groupes().length ? `${this.aRetirer().length} ${this.aRetirer().length > 1 ? 'prêtes' : 'prête'}, ${this.enAttente().length} en attente` : '',
  );

  protected readonly aAnnuler = signal<Groupe | undefined>(undefined);
  protected readonly erreur = signal('');
  protected readonly envoi = signal(false);

  protected titre(g: Groupe): string {
    return g.lignes.length > 1 ? `${g.lignes.length} médicaments` : this.medicaments.libelle(g.premiere.medicamentId);
  }

  protected detail(g: Groupe): string {
    const nom = this.lieux().get(g.pharmacieId)?.nom ?? '';
    if (g.lignes.length > 1) return nom;
    return this.medicaments.quantite(g.premiere.medicamentId, g.premiere.quantite) + (nom ? `, ${nom}` : '');
  }

  protected contenu(g: Groupe): string {
    return g.lignes.map((r) => `${this.medicaments.libelle(r.medicamentId)} (${this.medicaments.quantite(r.medicamentId, r.quantite)})`).join(', ');
  }

  protected surOrdonnance(g: Groupe): boolean {
    return g.lignes.some((r) => this.medicaments.get(r.medicamentId).surOrdonnance);
  }

  protected demanderAnnulation(g: Groupe): void {
    this.erreur.set('');
    this.aAnnuler.set(g);
  }

  protected annuler(g: Groupe): void {
    this.envoi.set(true);
    this.service.annuler(g.code).subscribe({
      next: () => {
        this.envoi.set(false);
        this.aAnnuler.set(undefined);
        this.reservations.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
        this.reservations.relancer();
      },
    });
  }
}
