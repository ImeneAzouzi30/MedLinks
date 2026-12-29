import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OffreService } from '../offres/offre.service';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { EntetePage } from '../partage/entete-page';
import { Reservation } from '../modeles';
import { charger } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { ReservationService } from '../services/reservation.service';

type OngletReservation = 'PHARMACIE' | 'OFFRE';

@Component({
  selector: 'app-reservations-administrateur',
  imports: [Attente, Avis, DatePipe, DecimalPipe, EntetePage, FormsModule],
  template: `
    <app-entete-page titre="Réservations" sousTitre="Suivi des réservations de médicaments en pharmacie et des offres fournisseurs" />
    <div class="onglets" role="group" aria-label="Type de réservation">
      <button class="btn" type="button" [attr.aria-pressed]="onglet() === 'PHARMACIE'" (click)="onglet.set('PHARMACIE')">Pharmacies ({{ reservationsPharmacie.donnees()?.length ?? '…' }})</button>
      <button class="btn" type="button" [attr.aria-pressed]="onglet() === 'OFFRE'" (click)="onglet.set('OFFRE')">Offres fournisseurs ({{ reservationsOffre.donnees()?.length ?? '…' }})</button>
    </div>

    @if (onglet() === 'PHARMACIE') {
      @if (reservationsPharmacie.donnees(); as liste) {
        <label class="champ recherche">Rechercher
          <input type="search" name="recherche-pharmacie" placeholder="Code, client, médicament, pharmacie ou statut" [ngModel]="recherche()" (ngModelChange)="recherche.set($event)" />
        </label>
        <p class="gris" role="status">{{ pharmacieFiltrees().length }} réservation(s) affichée(s) sur {{ liste.length }}</p>
        <div class="defile">
          <table class="tableau">
            <thead><tr><th scope="col">Code</th><th scope="col">Médicament</th><th scope="col">Client</th><th scope="col">Pharmacie (ID)</th><th scope="col">Quantité</th><th scope="col">Statut</th><th scope="col">Créée le</th></tr></thead>
            <tbody>
              @for (r of pharmacieFiltrees(); track r.id) {
                <tr>
                  <th scope="row">{{ r.code }}</th>
                  <td data-titre="Médicament">{{ medicaments.libelle(r.medicamentId) }}</td>
                  <td data-titre="Client">{{ r.nomClient || 'Compte n° ' + r.userId }}</td>
                  <td data-titre="Pharmacie">{{ r.pharmacieId }}</td>
                  <td data-titre="Quantité">{{ medicaments.quantite(r.medicamentId, r.quantite) }}</td>
                  <td data-titre="Statut">{{ r.statut }}</td>
                  <td data-titre="Créée le">{{ r.dateCreation | date: 'dd/MM/yyyy HH:mm' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="vide">{{ liste.length ? 'Aucune réservation ne correspond.' : 'Aucune réservation pour le moment.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (reservationsPharmacie.erreur()) {
        <app-avis titre="Réservations de pharmacie indisponibles" [texte]="reservationsPharmacie.erreur()">
          <button class="btn danger" type="button" (click)="reservationsPharmacie.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Chargement des réservations de pharmacie" />
      }
    } @else {
      @if (reservationsOffre.donnees(); as liste) {
        <label class="champ recherche">Rechercher
          <input type="search" name="recherche-offres" placeholder="Médicament, fournisseur ou statut" [ngModel]="recherche()" (ngModelChange)="recherche.set($event)" />
        </label>
        <p class="gris" role="status">{{ offreFiltrees().length }} réservation(s) affichée(s) sur {{ liste.length }}</p>
        <div class="defile">
          <table class="tableau">
            <thead><tr><th scope="col">Médicament</th><th scope="col">Fournisseur</th><th scope="col">Quantité</th><th scope="col">Montant</th><th scope="col">Statut</th><th scope="col">Créée le</th></tr></thead>
            <tbody>
              @for (r of offreFiltrees(); track r.id) {
                <tr>
                  <th scope="row">{{ r.medicamentNom }}<span>Offre n° {{ r.offreId }}</span></th>
                  <td data-titre="Fournisseur">{{ r.fournisseurNom }}</td>
                  <td data-titre="Quantité">{{ r.quantite }}</td>
                  <td data-titre="Montant">{{ r.prixUnitaire === 0 ? 'Don' : (r.prixUnitaire * r.quantite | number: '1.3-3') + ' DT' }}</td>
                  <td data-titre="Statut">{{ r.refusee ? 'Refusée (stock insuffisant)' : r.annulee ? 'Annulée' : 'Réservée' }}</td>
                  <td data-titre="Créée le">{{ r.dateCreation | date: 'dd/MM/yyyy HH:mm' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="vide">{{ liste.length ? 'Aucune réservation ne correspond.' : 'Aucune réservation pour le moment.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (reservationsOffre.erreur()) {
        <app-avis titre="Réservations d’offres indisponibles" [texte]="reservationsOffre.erreur()">
          <button class="btn danger" type="button" (click)="reservationsOffre.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Chargement des réservations d’offres" />
      }
    }
  `,
  styles: `
    .onglets { margin-bottom: 18px; }
    .recherche { max-width: 480px; margin-bottom: 8px; }
  `,
})
export class ReservationsAdministrateur {
  private readonly reservationService = inject(ReservationService);
  private readonly offreService = inject(OffreService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly reservationsPharmacie = charger(() => this.reservationService.toutesPourAdministrateur());
  protected readonly reservationsOffre = charger(() => this.offreService.reservationsPourAdministrateur());
  protected readonly onglet = signal<OngletReservation>('PHARMACIE');
  protected readonly recherche = signal('');

  protected readonly pharmacieFiltrees = computed(() => {
    const terme = this.recherche().trim().toLocaleLowerCase('fr');
    return (this.reservationsPharmacie.donnees() ?? []).filter((r) =>
      !terme || `${r.code} ${r.nomClient ?? ''} ${r.userId} ${this.medicaments.libelle(r.medicamentId)} ${r.pharmacieId} ${r.statut}`
        .toLocaleLowerCase('fr').includes(terme),
    );
  });

  protected readonly offreFiltrees = computed(() => {
    const terme = this.recherche().trim().toLocaleLowerCase('fr');
    return (this.reservationsOffre.donnees() ?? []).filter((r) =>
      !terme || `${r.medicamentNom} ${r.fournisseurNom} ${r.refusee ? 'refusée' : r.annulee ? 'annulée' : 'réservée'}`
        .toLocaleLowerCase('fr').includes(terme),
    );
  });
}
