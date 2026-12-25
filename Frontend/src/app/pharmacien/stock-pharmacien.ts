import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { Stock } from '../modeles';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { EntetePage } from '../partage/entete-page';
import { Fenetre } from '../partage/fenetre';
import { Jauge } from '../partage/jauge';
import { allerALaFaute, entierPositif } from '../partage/saisie';
import { charger, messageErreur } from '../services/chargement';
import { etatStock, niveauStock } from '../services/formats';
import { correspond, MedicamentService } from '../services/medicament.service';
import { PharmacieService } from '../services/pharmacie.service';
import { PharmacieCourante } from './pharmacie-courante';
import { SansPharmacie } from './sans-pharmacie';

type Onglet = 'TOUS' | 'FAIBLE' | 'RUPTURE';

@Component({
  selector: 'app-stock-pharmacien',
  imports: [Attente, Avis, Badge, EntetePage, Fenetre, FormsModule, Jauge, SansPharmacie],
  template: `
    @if (courante.pharmacie()) {
      <app-entete-page titre="Stock" [sousTitre]="resume()">
        <button class="btn" type="button" [disabled]="!stocks.donnees() || !absents().length" (click)="ouvrir('ajout')">Ajouter un médicament</button>
      </app-entete-page>
      @if (visibles(); as liste) {
        <label class="champ recherche">Rechercher<input name="recherche" type="search" placeholder="Nom, dosage ou principe actif" [ngModel]="texte()" (ngModelChange)="texte.set($event)" /></label>
        <div class="onglets" role="group" aria-label="Filtrer par état">
          @for (o of onglets; track o.valeur) {
            <button class="btn" type="button" [attr.aria-pressed]="onglet() === o.valeur" (click)="onglet.set(o.valeur)">{{ o.texte }}</button>
          }
        </div>
        <div class="defile">
          <table class="tableau">
            <thead><tr><th scope="col">Médicament</th><th scope="col">Disponible</th><th scope="col">Mis de côté</th><th scope="col">Seuil</th><th scope="col">État</th><th scope="col">Actions</th></tr></thead>
            <tbody>
              @for (s of liste; track s.id) {
                @let nom = medicaments.libelle(s.medicamentId);
                <tr>
                  <th scope="row">{{ nom }}</th>
                  <td data-titre="Disponible"><span class="nombre">{{ s.quantite }}</span><app-jauge [valeur]="niveau(s)" [ton]="tons[etat(s)]" [libelle]="'Niveau du stock : ' + niveau(s) + ' %'" /></td>
                  <td data-titre="Mis de côté">{{ s.reservees }}</td>
                  <td data-titre="Seuil">{{ s.seuilCritique }}</td>
                  <td data-titre="État"><app-badge [nom]="etat(s)" /></td>
                  <td>
                    <div class="actions">
                      <button class="lien" type="button" (click)="ouvrir('modification', s)" [attr.aria-label]="'Modifier ' + nom">Modifier</button>
                      <button class="lien rouge" type="button" (click)="ouvrir('retrait', s)" [attr.aria-label]="'Retirer ' + nom">Retirer</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="vide">{{ texte().trim() ? 'Aucun médicament ne correspond à « ' + texte().trim() + ' ».' : onglet() === 'TOUS' ? 'Votre stock est vide.' : 'Aucun médicament dans cet état.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (stocks.erreur()) {
        <app-avis titre="Stock indisponible" [texte]="stocks.erreur()">
          <button class="btn danger" type="button" (click)="stocks.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Chargement du stock" />
      }
    } @else {
      <app-sans-pharmacie />
    }

    @if (fenetre() === 'retrait' && cible(); as s) {
      <app-fenetre [titre]="'Retirer ' + medicaments.libelle(s.medicamentId) + ' du stock ?'" (ferme)="fermer()">
        @if (s.reservees) {<p><strong>{{ medicaments.quantite(s.medicamentId, s.reservees) }} de côté pour des clients.</strong> Terminez d’abord ces réservations.</p>}
        <p>Ce médicament ne sera plus proposé aux clients. Pour une rupture passagère, mettez plutôt la quantité à 0.</p>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="fermer()">Annuler</button>
          <button class="btn danger" type="button" [disabled]="envoi() || s.reservees > 0" (click)="retirer(s)">Retirer du stock</button>
        </div>
      </app-fenetre>
    } @else if (fenetre()) {
      <app-fenetre [titre]="cible() ? 'Modifier ' + medicaments.libelle(cible()!.medicamentId) : 'Ajouter un médicament'" (ferme)="fermer()">
        <form (ngSubmit)="enregistrer()">
          <div class="formulaire">
            @if (!cible()) {
              <label class="champ entier">Médicament
                <select name="m" [(ngModel)]="medicamentId">
                  @for (m of absents(); track m.id) {<option [ngValue]="m.id">{{ medicaments.libelle(m.id) }}</option>}
                </select>
              </label>
            }
            <label class="champ">Quantité disponible<input name="q" type="number" inputmode="numeric" min="0" step="1" [(ngModel)]="quantite" [attr.aria-invalid]="tente() && !quantiteValide()" />@if (tente() && !quantiteValide()) {<span class="faute">Écrivez un nombre entier, 0 ou plus.</span>}</label>
            <label class="champ">Seuil d’alerte<input name="s" type="number" inputmode="numeric" min="0" step="1" [(ngModel)]="seuil" [attr.aria-invalid]="tente() && !seuilValide()" />@if (tente() && !seuilValide()) {<span class="faute">Écrivez un nombre entier, 0 ou plus.</span>}</label>
          </div>
          @if (cible(); as s) {@if (s.reservees) {<p>Déjà de côté pour des clients, à ne pas compter ici : <strong>{{ medicaments.quantite(s.medicamentId, s.reservees) }}</strong>. Total attendu en rayon : {{ s.quantite + s.reservees }}.</p>}}
          @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
          <div class="actions-fenetre">
            <button class="btn clair" type="button" (click)="fermer()">Annuler</button>
            <button class="btn" [disabled]="envoi()">{{ cible() ? 'Enregistrer' : 'Ajouter' }}</button>
          </div>
        </form>
      </app-fenetre>
    }
  `,
  styles: `.formulaire { align-items: flex-start; } .recherche { max-width: 420px; margin-bottom: 16px; } .onglets { margin-bottom: 16px; } .actions { display: flex; gap: 18px; }`,
})
export class StockPharmacien {
  private readonly service = inject(PharmacieService);
  protected readonly courante = inject(PharmacieCourante);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly niveau = niveauStock;
  protected readonly etat = etatStock;
  protected readonly tons = { RUPTURE: 'alerte', FAIBLE: 'attention', EN_STOCK: '' } as const;
  protected readonly onglets: { valeur: Onglet; texte: string }[] = [
    { valeur: 'TOUS', texte: 'Tous' },
    { valeur: 'FAIBLE', texte: 'Stock faible' },
    { valeur: 'RUPTURE', texte: 'Rupture' },
  ];
  protected readonly onglet = signal<Onglet>('TOUS');
  protected readonly texte = signal('');

  protected readonly stocks = charger(() => {
    const id = this.courante.pharmacieId();
    return id ? this.service.stocks(id) : undefined;
  }, 30_000);
  protected readonly visibles = computed(() => {
    const onglet = this.onglet();
    const texte = this.texte();
    return this.stocks.donnees()
      ?.filter((s) => (onglet === 'TOUS' || etatStock(s) === onglet)
        && correspond(`${this.medicaments.libelle(s.medicamentId)} ${this.medicaments.get(s.medicamentId).principeActif ?? ''}`, texte))
      .sort((a, b) => a.quantite - b.quantite);
  });
  protected readonly absents = computed(() => {
    const presents = new Set(this.stocks.donnees()?.map((s) => s.medicamentId));
    return this.medicaments.liste.filter((m) => !presents.has(m.id));
  });
  protected readonly resume = computed(() => {
    const liste = this.stocks.donnees();
    if (!liste) return '';
    const ruptures = liste.filter((s) => etatStock(s) === 'RUPTURE').length;
    const faibles = liste.filter((s) => etatStock(s) === 'FAIBLE').length;
    return `${ruptures} rupture${ruptures > 1 ? 's' : ''}, ${faibles} stock${faibles > 1 ? 's' : ''} faible${faibles > 1 ? 's' : ''}`;
  });

  protected readonly fenetre = signal<'ajout' | 'modification' | 'retrait' | undefined>(undefined);
  protected readonly cible = signal<Stock | undefined>(undefined);
  protected readonly medicamentId = signal<number | undefined>(undefined);
  protected readonly quantite = signal<number | null>(0);
  protected readonly seuil = signal<number | null>(0);
  protected readonly erreur = signal('');
  protected readonly envoi = signal(false);
  protected readonly tente = signal(false);
  protected readonly quantiteValide = computed(() => entierPositif(this.quantite()));
  protected readonly seuilValide = computed(() => entierPositif(this.seuil()));
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  protected ouvrir(fenetre: 'ajout' | 'modification' | 'retrait', s?: Stock): void {
    this.cible.set(s);
    this.medicamentId.set(this.absents()[0]?.id);
    this.quantite.set(s?.quantite ?? null);
    this.seuil.set(s?.seuilCritique ?? 5);
    this.erreur.set('');
    this.tente.set(false);
    this.fenetre.set(fenetre);
  }

  protected fermer(): void {
    this.fenetre.set(undefined);
  }

  protected enregistrer(): void {
    const id = this.courante.pharmacieId();
    const s = this.cible();
    this.tente.set(true);
    const valide = this.quantiteValide() && this.seuilValide();
    if (!valide) allerALaFaute(this.hote.nativeElement);
    if (!id || this.envoi() || !valide || (!s && !this.medicamentId())) return;
    const quantite = this.quantite()!;
    const seuilCritique = this.seuil()!;
    if (!s) {
      this.envoyer(this.service.ajouterStock(id, { medicamentId: this.medicamentId()!, quantite, seuilCritique }));
      return;
    }
    // on n'envoie que ce qui change : une réservation a pu modifier la quantité entre-temps
    this.envoyer(this.service.modifierStock(id, s.medicamentId, {
      ...(quantite !== s.quantite && { quantite }),
      ...(seuilCritique !== s.seuilCritique && { seuilCritique }),
    }));
  }

  protected retirer(s: Stock): void {
    this.envoyer(this.service.retirerStock(s.pharmacieId, s.medicamentId));
  }

  private envoyer(requete: Observable<unknown>): void {
    this.envoi.set(true);
    this.erreur.set('');
    requete.subscribe({
      next: () => {
        this.envoi.set(false);
        this.fermer();
        this.stocks.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
