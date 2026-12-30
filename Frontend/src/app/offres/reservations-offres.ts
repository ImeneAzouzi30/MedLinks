import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { Fenetre } from '../partage/fenetre';
import { FournisseurService } from '../fournisseur/fournisseur.service';
import { charger, messageErreur } from '../services/chargement';
import { OffreService, ReservationOffre } from './offre.service';

/** Partie « offres » de la page Mes réservations. */
@Component({
  selector: 'app-reservations-offres',
  imports: [DatePipe, DecimalPipe, Fenetre, RouterLink],
  template: `
    @if (liste.erreur()) {
      <p class="erreur-champ" role="alert">Réservations d’offres indisponibles. {{ liste.erreur() }}</p>
    }
    @if (nombre()) {
      <section>
        <div class="rangee entre">
          <h2 class="titre-section">Offres réservées</h2>
          <a class="lien" [routerLink]="lienOffres">Voir les offres</a>
        </div>
        <ul class="sans-puces">
          @for (r of liste.donnees(); track r.id) {
            <li class="ligne">
              <div class="produit"><strong>{{ r.medicamentNom }}</strong><div class="gris">{{ r.quantite }} unité(s), {{ r.fournisseurNom }}</div>
                @if (contacts().get(r.fournisseurNom); as f) {<div>Gouvernorat : {{ f.gouvernorat }}</div><div>Tél. <a class="lien" [href]="'tel:' + f.telephone">{{ f.telephone }}</a></div>}
              </div>
              <div class="infos">
                <strong>{{ r.prixUnitaire ? (r.prixUnitaire * r.quantite | number: '1.3-3') + ' DT' : 'Don' }}</strong>
                <div class="gris">{{ r.refusee ? 'Refusée (stock insuffisant)' : r.annulee ? 'Annulée' : 'Réservée' }} le {{ r.dateCreation | date: 'dd/MM/yyyy HH:mm' }}</div>
              </div>
              @if (!r.annulee && !r.refusee) {
                <button class="btn danger-clair" type="button" (click)="demander(r)">Annuler la réservation</button>
              }
            </li>
          }
        </ul>
      </section>
    }

    @if (aAnnuler(); as r) {
      <app-fenetre titre="Annuler cette réservation ?" (ferme)="aAnnuler.set(null)">
        <p>{{ r.medicamentNom }} ({{ r.quantite }} unité(s)), {{ r.fournisseurNom }}.</p>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="aAnnuler.set(null)">Garder</button>
          <button class="btn danger" type="button" [disabled]="envoi()" (click)="annuler(r)">Annuler la réservation</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `
    .entre { margin-bottom: 14px; }
    .entre .titre-section { margin: 0; }
    .ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 24px; padding: 14px 24px; margin-bottom: 14px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); }
    .produit { flex: 2 1 220px; }
    .produit strong { font-size: 18px; color: var(--nuit); }
    .infos { flex: 1 1 220px; }
  `,
})
export class ReservationsOffres {
  private readonly auth = inject(AuthService);
  private readonly service = inject(OffreService);
  private readonly fournisseurs = inject(FournisseurService);

  protected readonly lienOffres = inject(Router).url.startsWith('/pharmacien') ? '/pharmacien/offres' : '/offres';
  protected readonly liste = charger(() => (this.auth.profil() ? this.service.mesReservations() : undefined), 10_000);
  /** Lu par la page pour ne pas afficher « Aucune réservation ». */
  readonly nombre = computed(() => this.liste.donnees()?.length ?? 0);

  /** Si le chargement échoue, la liste reste affichée sans téléphone ni gouvernorat. */
  private readonly profils = charger(() => (this.nombre() ? this.fournisseurs.listerPourAdministrateur() : undefined));
  protected readonly contacts = computed(() => new Map(this.profils.donnees()?.map((f) => [f.nom, f])));

  protected readonly aAnnuler = signal<ReservationOffre | null>(null);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected demander(r: ReservationOffre): void {
    this.erreur.set('');
    this.aAnnuler.set(r);
  }

  protected annuler(r: ReservationOffre): void {
    this.envoi.set(true);
    this.service.annuler(r.id).subscribe({
      next: () => {
        this.envoi.set(false);
        this.aAnnuler.set(null);
        this.liste.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}