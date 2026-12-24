import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { EntetePage } from '../partage/entete-page';
import { charger } from '../services/chargement';
import { jourHeure } from '../services/formats';
import { PharmacieService } from '../services/pharmacie.service';
import { TablePharmacies } from './table-pharmacies';

@Component({
  selector: 'app-tableau-administrateur',
  imports: [Attente, Avis, EntetePage, RouterLink, TablePharmacies],
  template: `
    <app-entete-page [titre]="titre()" sousTitre="Elles restent invisibles aux clients jusqu’à votre décision" />
    @if (pharmacies.donnees()) {
      <div class="pile">
        <app-table-pharmacies [pharmacies]="aValider()" vide="Aucune pharmacie à valider." />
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
  protected readonly aValider = computed(() => this.pharmacies.donnees()?.filter((p) => p.statut === 'EN_ATTENTE') ?? []);
  protected readonly deGarde = computed(() => this.pharmacies.donnees()?.filter((p) => p.statut === 'VALIDEE' && p.actif && p.gardeActive) ?? []);
  protected readonly titre = computed(() => {
    if (!this.pharmacies.donnees()) return 'Tableau de bord';
    const n = this.aValider().length;
    return n === 0 ? 'Aucune pharmacie à valider' : `${n} pharmacie${n > 1 ? 's' : ''} à valider`;
  });
}
