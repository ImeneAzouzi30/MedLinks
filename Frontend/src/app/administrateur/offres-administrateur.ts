import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TypeFournisseur } from '../fournisseur/fournisseur.service';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { EntetePage } from '../partage/entete-page';
import { charger } from '../services/chargement';
import { Offre, OffreService, StatutOffre } from '../offres/offre.service';

@Component({
  selector: 'app-offres-administrateur',
  imports: [Attente, Avis, DatePipe, DecimalPipe, EntetePage, FormsModule],
  template: `
    <app-entete-page titre="Offres fournisseurs" sousTitre="Toutes les offres du service approvisionnement" />
    @if (offres.donnees(); as liste) {
      <div class="formulaire filtres">
        <label class="champ">Rechercher
          <input type="search" name="recherche" placeholder="Médicament ou fournisseur" [ngModel]="recherche()" (ngModelChange)="recherche.set($event)" />
        </label>
        <label class="champ">Type de fournisseur
          <select name="type" [ngModel]="type()" (ngModelChange)="type.set($event)">
            <option value="">Tous les types</option>
            <option value="LABORATOIRE">Laboratoire</option>
            <option value="SOLIDAIRE">Solidaire</option>
          </select>
        </label>
        <label class="champ">Statut
          <select name="statut" [ngModel]="statut()" (ngModelChange)="statut.set($event)">
            <option value="">Tous les statuts</option>
            <option value="ACTIVE">Active</option>
            <option value="EPUISEE">Épuisée</option>
            <option value="RETIREE">Retirée</option>
            <option value="EXPIREE">Expirée</option>
          </select>
        </label>
        <span class="gris" role="status">{{ visibles().length }} sur {{ liste.length }} offre(s)</span>
      </div>
      <div class="defile">
        <table class="tableau">
          <thead><tr><th scope="col">Médicament</th><th scope="col">Fournisseur</th><th scope="col">Type</th><th scope="col">Disponible</th><th scope="col">Prix unitaire</th><th scope="col">Expiration</th><th scope="col">Statut</th></tr></thead>
          <tbody>
            @for (o of visibles(); track o.id) {
              <tr>
                <th scope="row">{{ o.medicamentNom }}</th>
                <td data-titre="Fournisseur">{{ o.fournisseurNom }}</td>
                <td data-titre="Type">{{ o.typeFournisseur === 'LABORATOIRE' ? 'Laboratoire' : 'Solidaire' }}</td>
                <td data-titre="Disponible">{{ o.quantiteDisponible }}</td>
                <td data-titre="Prix unitaire">{{ o.prixUnitaire === 0 ? 'Don' : (o.prixUnitaire | number: '1.3-3') + ' DT' }}</td>
                <td data-titre="Expiration">{{ o.dateExpiration | date: 'dd/MM/yyyy' }}</td>
                <td data-titre="Statut">{{ libelleStatut(o.statut) }}</td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="vide">{{ liste.length ? 'Aucune offre ne correspond.' : 'Aucune offre enregistrée.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (offres.erreur()) {
      <app-avis titre="Offres indisponibles" [texte]="offres.erreur()">
        <button class="btn danger" type="button" (click)="offres.relancer()">Réessayer</button>
      </app-avis>
    } @else {
      <app-attente titre="Chargement des offres" />
    }
  `,
  styles: `.filtres { margin-bottom: 16px; }`,
})
export class OffresAdministrateur {
  private readonly service = inject(OffreService);
  protected readonly offres = charger(() => this.service.disponibles());
  protected readonly recherche = signal('');
  protected readonly type = signal<TypeFournisseur | ''>('');
  protected readonly statut = signal<StatutOffre | ''>('');

  protected readonly visibles = computed(() => {
    const terme = this.recherche().trim().toLocaleLowerCase('fr');
    const type = this.type();
    const statut = this.statut();
    return (this.offres.donnees() ?? []).filter((o) =>
      (!terme || `${o.medicamentNom} ${o.fournisseurNom}`.toLocaleLowerCase('fr').includes(terme))
      && (!type || o.typeFournisseur === type)
      && (!statut || o.statut === statut),
    );
  });

  protected libelleStatut(statut: StatutOffre): string {
    return statut === 'ACTIVE' ? 'Active' : statut === 'EPUISEE' ? 'Épuisée' : statut === 'RETIREE' ? 'Retirée' : 'Expirée';
  }
}
