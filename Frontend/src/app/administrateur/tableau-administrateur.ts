import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { OffreService } from '../offres/offre.service';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Bilan, Chiffre } from '../partage/bilan';
import { EntetePage } from '../partage/entete-page';
import { StatutReservation } from '../modeles';
import { charger } from '../services/chargement';
import { jourHeure } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';
import { TablePharmacies } from './table-pharmacies';

@Component({
  selector: 'app-tableau-administrateur',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Attente, Avis, Bilan, EntetePage, RouterLink, TablePharmacies],
  template: `
    <app-entete-page [titre]="titre()" sousTitre="Elles restent invisibles aux clients jusqu’à votre décision" />
    @if (pharmacies.donnees()) {
      <div class="pile">
        <app-table-pharmacies [pharmacies]="aValider()" vide="Aucune pharmacie à valider." />
        <section>
          <h2>MedLinks en chiffres</h2>
          <app-bilan [chiffres]="general()" />
        </section>
        <section>
          <div class="rangee entre">
            <h2>Réservations en pharmacie</h2>
            <a class="lien" routerLink="/administrateur/reservations">Voir toutes les réservations</a>
          </div>
          @if (statistiques.erreur()) {
            <app-avis titre="Réservations en pharmacie indisponibles" [texte]="statistiques.erreur()">
              <button class="btn danger" type="button" (click)="statistiques.relancer()">Réessayer</button>
            </app-avis>
          } @else {
            <app-bilan [chiffres]="suivi()" />
          }
        </section>
        <section>
          <div class="rangee entre">
            <h2>Réservations d’offres fournisseurs</h2>
            <a class="lien" routerLink="/administrateur/reservations">Voir le détail</a>
          </div>
          @if (reservationsOffres.erreur()) {
            <app-avis titre="Réservations d’offres indisponibles" [texte]="reservationsOffres.erreur()">
              <button class="btn danger" type="button" (click)="reservationsOffres.relancer()">Réessayer</button>
            </app-avis>
          } @else {
            <app-bilan [chiffres]="suiviOffres()" />
          }
        </section>
        @if (statistiques.donnees(); as s) {
          <section>
            <h2>Médicaments les plus demandés</h2>
            <div class="defile">
              <table class="tableau court">
                <thead><tr><th scope="col">Médicament</th><th scope="col">Réservations</th><th scope="col">Quantité</th></tr></thead>
                <tbody>
                  @for (d of s.plusDemandes; track d.medicamentId) {
                    <tr><th scope="row">{{ medicaments.libelle(d.medicamentId) }}</th><td data-titre="Réservations">{{ d.reservations }}</td><td data-titre="Quantité">{{ medicaments.quantite(d.medicamentId, d.boites) }}</td></tr>
                  } @empty {
                    <tr><td colspan="3" class="vide">Aucune réservation pour le moment.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }
        <section>
          <div class="rangee entre"><h2>Pharmacies de garde en ce moment</h2><a class="lien" routerLink="/administrateur/pharmacies">Toutes les pharmacies</a></div>
          <div class="defile">
            <table class="tableau court">
              <thead><tr><th scope="col">Pharmacie</th><th scope="col">Adresse</th><th scope="col">Fin de garde</th></tr></thead>
              <tbody>
                @for (p of deGarde(); track p.id) {
                  <tr><th scope="row">{{ p.nom }}</th><td data-titre="Adresse">{{ p.adresse }}, {{ p.ville }}</td><td data-titre="Fin de garde">{{ p.gardeExpireLe ? jourHeure(p.gardeExpireLe) : 'Sans limite' }}</td></tr>
                } @empty {
                  <tr><td colspan="3" class="vide">Aucune pharmacie de garde.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>
    } @else if (pharmacies.erreur()) {
      <app-avis titre="Pharmacies indisponibles" [texte]="pharmacies.erreur()">
        <button class="btn danger" type="button" (click)="pharmacies.relancer()">Réessayer</button>
      </app-avis>
    } @else {
      <app-attente titre="Chargement des pharmacies" />
    }
  `,
  styles: `h2 { margin: 0; font-size: 26px; } td { text-wrap: pretty; }`,
})
export class TableauAdministrateur {
  private readonly service = inject(PharmacieService);
  protected readonly jourHeure = jourHeure;
  protected readonly pharmacies = charger(() => this.service.lister(), 30_000);
  private readonly http = inject(HttpClient);
  private readonly reservations = inject(ReservationService);
  private readonly offres = inject(OffreService);
  protected readonly medicaments = inject(MedicamentService);
  private readonly comptes = charger(() => this.http.get<{ role: string }[]>(`${environment.apiUrl}/user/api/users`), 30_000);
  protected readonly statistiques = charger(() => this.reservations.statistiques(), 30_000);
  protected readonly reservationsOffres = charger(() => this.offres.reservationsPourAdministrateur(), 30_000);

  protected readonly general = computed<Chiffre[]>(() => {
    const comptes = this.comptes.donnees();
    return [
      { nom: 'Clients', valeur: comptes?.filter((c) => c.role === 'PATIENT').length },
      { nom: 'Pharmaciens', valeur: comptes?.filter((c) => c.role === 'PHARMACIEN').length },
      { nom: 'Pharmacies validées', valeur: this.pharmacies.donnees()?.filter((p) => p.statut === 'VALIDEE').length },
      { nom: 'Médicaments proposés', valeur: this.medicaments.pret() && !this.medicaments.erreur() ? this.medicaments.liste.length : undefined },
    ];
  });
  protected readonly suivi = computed<Chiffre[]>(() => {
    const s = this.statistiques.donnees();
    const nombre = (statut: StatutReservation) => s && (s.parStatut.find((p) => p.statut === statut)?.nombre ?? 0);
    return [
      { nom: 'Au total', valeur: s?.total },
      { nom: 'En attente', valeur: nombre('EN_ATTENTE') },
      { nom: 'Confirmées', valeur: nombre('CONFIRMEE') },
      { nom: 'Remises', valeur: nombre('RETIREE') },
      { nom: 'Annulées', valeur: nombre('ANNULEE') },
      { nom: 'Refusées', valeur: nombre('REFUSEE') },
      { nom: 'Expirées', valeur: nombre('EXPIREE') },
    ];
  });
  protected readonly suiviOffres = computed<Chiffre[]>(() => {
    const liste = this.reservationsOffres.donnees();
    return [
      { nom: 'Au total', valeur: liste?.length },
      { nom: 'Réservées', valeur: liste?.filter((r) => !r.annulee && !r.refusee).length },
      { nom: 'Annulées', valeur: liste?.filter((r) => r.annulee).length },
      { nom: 'Refusées', valeur: liste?.filter((r) => r.refusee).length },
    ];
  });
  protected readonly aValider = computed(() => this.pharmacies.donnees()?.filter((p) => p.statut === 'EN_ATTENTE') ?? []);
  protected readonly deGarde = computed(() => this.pharmacies.donnees()?.filter((p) => p.statut === 'VALIDEE' && p.actif && p.gardeActive) ?? []);
  protected readonly titre = computed(() => {
    if (!this.pharmacies.donnees()) return 'Tableau de bord';
    const n = this.aValider().length;
    return n === 0 ? 'Aucune pharmacie à valider' : `${n} pharmacie${n > 1 ? 's' : ''} à valider`;
  });
}
