import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatutPharmacie } from '../modeles';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { EntetePage } from '../partage/entete-page';
import { Icone } from '../partage/icone';
import { charger } from '../services/chargement';
import { PharmacieService } from '../services/pharmacie.service';
import { TablePharmacies } from './table-pharmacies';

type Onglet = StatutPharmacie | 'TOUTES' | 'DESACTIVEE';

@Component({
  selector: 'app-pharmacies-administrateur',
  imports: [Attente, Avis, EntetePage, Icone, RouterLink, TablePharmacies],
  template: `
    <app-entete-page titre="Pharmacies" sousTitre="Seules les pharmacies validées et actives sont visibles par les clients">
      <a class="btn" routerLink="/administrateur/pharmacies/nouvelle"><app-icone nom="plus" />Créer une pharmacie</a>
    </app-entete-page>
    @if (visibles(); as liste) {
      <div class="onglets" role="group" aria-label="Filtrer par statut">
        @for (o of onglets; track o.valeur) {
          <button class="btn" type="button" [attr.aria-pressed]="onglet() === o.valeur" (click)="onglet.set(o.valeur)">{{ o.texte }}</button>
        }
      </div>
      <app-table-pharmacies [pharmacies]="liste" vide="Aucune pharmacie ici." />
    } @else if (pharmacies.erreur()) {
      <app-avis titre="Pharmacies indisponibles" [texte]="pharmacies.erreur()">
        <button class="btn danger" type="button" (click)="pharmacies.relancer()">Réessayer</button>
      </app-avis>
    } @else {
      <app-attente titre="Chargement des pharmacies" />
    }
  `,
  styles: `.onglets { margin-bottom: 16px; }`,
})
export class PharmaciesAdministrateur {
  private readonly service = inject(PharmacieService);
  protected readonly pharmacies = charger(() => this.service.lister());
  protected readonly onglets: { valeur: Onglet; texte: string }[] = [
    { valeur: 'TOUTES', texte: 'Toutes' },
    { valeur: 'EN_ATTENTE', texte: 'En attente' },
    { valeur: 'VALIDEE', texte: 'Validées' },
    { valeur: 'REJETEE', texte: 'Rejetées' },
    { valeur: 'DESACTIVEE', texte: 'Désactivées' },
  ];
  protected readonly onglet = signal<Onglet>('TOUTES');
  protected readonly visibles = computed(() => {
    const onglet = this.onglet();
    return this.pharmacies.donnees()?.filter((p) => onglet === 'TOUTES' || (onglet === 'DESACTIVEE' ? !p.actif : p.statut === onglet));
  });
}
