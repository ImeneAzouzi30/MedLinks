import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { MedicineService } from '../medicine/core/medicine.service';
import { Medicine } from '../medicine/core/models';
import { UiService } from '../medicine/core/ui.service';
import { Pills } from '../medicine/shared/art';
import { MedicineForm } from '../medicine/shared/medicine-form';
import { ActionsOffre } from '../offres/actions-offre';
import { CarteOffre } from '../offres/carte-offre';
import { Offre, OffreService, StatutOffre } from '../offres/offre.service';
import { Attente } from '../partage/attente';
import { Fenetre } from '../partage/fenetre';
import { charger, messageErreur } from '../services/chargement';

@Component({
  selector: 'app-mes-offres',
  imports: [ActionsOffre, Attente, CarteOffre, Fenetre, FormsModule, MedicineForm, Pills],
  template: `
    <div class="med-zone">
      <header class="banner"><div><h1>Mes offres</h1><p>Les médicaments que vous proposez</p></div><app-pills /></header>

      <div class="toolbar">
        @for (f of filtres; track f.valeur) {
          <button class="chip" type="button" [class.on]="filtre() === f.valeur" [attr.aria-pressed]="filtre() === f.valeur" (click)="filtre.set(f.valeur)">{{ f.texte }}</button>
        }
        <input type="search" class="grow" aria-label="Rechercher dans mes offres" placeholder="Nom du médicament" [value]="recherche()" (input)="recherche.set($any($event.target).value)" />
        <button class="btn primary" type="button" (click)="ouvrirCreation()">Ajouter une offre</button>
      </div>

      @if (erreur() && !formulaireOuvert()) {<div class="panel" role="alert">{{ erreur() }}</div>}

      @if (offres.donnees()) {
        <section class="cards">
          @for (o of visibles(); track o.id) {
            <app-carte-offre [offre]="o" [catalogue]="catalogue.donnees() ?? []">
              <app-actions-offre [statut]="o.statut" (modifier)="ouvrirModification(o)" (basculer)="changerStatut(o, o.statut === 'ACTIVE' ? 'RETIREE' : 'ACTIVE')" (supprimer)="aSupprimer.set(o)" />
            </app-carte-offre>
          } @empty {
            <p class="panel muted">Aucune offre.</p>
          }
        </section>
      } @else if (offres.erreur()) {
        <div class="panel state"><p>{{ offres.erreur() }}</p><button class="btn" type="button" (click)="offres.relancer()">Réessayer</button></div>
      } @else {
        <app-attente titre="Chargement de vos offres" />
      }

      @if (nouveauMedicament()) {
        <app-medicine-form (closed)="nouveauMedicament.set(false)" (saved)="medicamentAjoute($event)" />
      }
      <div class="toasts" aria-live="polite">
        @for (t of ui.toasts(); track t.id) { <div class="toast" [class]="t.type">{{ t.text }}</div> }
      </div>
    </div>

    @if (formulaireOuvert() && !nouveauMedicament()) {
      <app-fenetre [titre]="modifiee() ? 'Modifier l’offre' : 'Nouvelle offre'" (ferme)="fermer()">
          <form class="formulaire" (ngSubmit)="enregistrer()">
            @if (modifiee(); as o) {
              <p class="entier">Médicament : <strong>{{ o.medicamentNom }}</strong> (non modifiable)</p>
            } @else {
              <label class="champ entier">Médicament
                <select name="medicament" [(ngModel)]="medicamentNom">
                  <option value="">Choisir…</option>
                  @for (m of medicaments(); track m) {<option [value]="m">{{ m }}</option>}
                </select>
              </label>
              <button class="lien" type="button" (click)="nouveauMedicament.set(true)">Médicament absent de la liste ? L’ajouter</button>
            }
            <label class="champ">Quantité<input name="quantite" type="number" min="1" [(ngModel)]="quantite" /></label>
            <label class="champ">Prix unitaire (DT)<input name="prix" type="number" min="0" step="0.001" [(ngModel)]="prix" /></label>
            <label class="champ">Date d’expiration<input name="expiration" type="date" [(ngModel)]="expiration" /></label>
            @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
            <div class="actions-fenetre">
              <button class="btn clair" type="button" (click)="fermer()">Annuler</button>
              <button class="btn" type="submit" [disabled]="envoi()">Enregistrer</button>
            </div>
          </form>
      </app-fenetre>
    }

    @if (aSupprimer(); as o) {
      <app-fenetre titre="Supprimer cette offre ?" (ferme)="aSupprimer.set(null)">
        <p>{{ o.medicamentNom }}</p>
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="aSupprimer.set(null)">Annuler</button>
          <button class="btn danger" type="button" (click)="supprimer(o)">Supprimer</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `
    .entier, .lien, .erreur-champ, .actions-fenetre { flex-basis: 100%; margin: 0; }
    .lien { justify-content: flex-start; }
  `,
})
export class MesOffres {
  private readonly service = inject(OffreService);
  protected readonly offres = charger(() => this.service.mesOffres());

  private readonly medicamentsCatalogue = inject(MedicineService);
  protected readonly catalogue = charger(() => this.medicamentsCatalogue.findAll());
  protected readonly filtres = [
    { valeur: '', texte: 'Toutes' },
    { valeur: 'ACTIVE', texte: 'Disponibles' },
    { valeur: 'RETIREE', texte: 'Retirées' },
  ];
  protected readonly filtre = signal('');
  protected readonly recherche = signal('');
  protected readonly visibles = computed(() =>
    (this.offres.donnees() ?? []).filter(
      (o) =>
        (!this.filtre() || o.statut === this.filtre()) &&
        (o.medicamentNom ?? '').toLowerCase().includes(this.recherche().trim().toLowerCase()),
    ),
  );

  protected readonly formulaireOuvert = signal(false);
  protected readonly modifiee = signal<Offre | null>(null);
  protected readonly nouveauMedicament = signal(false);
  protected readonly ui = inject(UiService);
  protected readonly aSupprimer = signal<Offre | null>(null);
  protected readonly medicaments = signal<string[]>([]);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected medicamentNom = '';
  protected quantite: number | null = null;
  protected prix: number | null = null;
  protected expiration = '';

  protected ouvrirCreation(): void {
    this.ouvrir(null);
    this.service.medicaments().subscribe({
      next: (liste) => this.medicaments.set(liste.map((m) => m.nom)),
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  protected ouvrirModification(o: Offre): void {
    this.ouvrir(o);
  }

  protected fermer(): void {
    this.formulaireOuvert.set(false);
    this.nouveauMedicament.set(false);
    this.erreur.set('');
  }

  /** Le médicament est créé dans le catalogue : on relit la liste et on le sélectionne. */
  protected medicamentAjoute(m: Medicine): void {
    this.nouveauMedicament.set(false);
    this.catalogue.relancer();
    this.service.medicaments().subscribe({
      next: (liste) => {
        const noms = liste.map((x) => x.nom);
        this.medicaments.set(noms);
        this.medicamentNom = noms.find((n) => n === `${m.name} ${m.dosage} (${m.form})`) ?? noms.find((n) => n === m.name) ?? '';
      },
      error: (e: unknown) => this.erreur.set(messageErreur(e)),
    });
  }

  protected enregistrer(): void {
    const o = this.modifiee();
    if (!o && !this.medicamentNom) return this.erreur.set('Choisissez un médicament.');
    if (!Number.isInteger(this.quantite) || this.quantite! < 1) return this.erreur.set('Quantité : au moins 1.');
    if (this.prix === null || this.prix < 0) return this.erreur.set('Indiquez un prix (0 pour un don).');
    if (!this.expiration) return this.erreur.set('Indiquez la date d’expiration.');

    const saisie = { quantiteDisponible: this.quantite!, prixUnitaire: this.prix, dateExpiration: this.expiration };
    const appel = o ? this.service.modifier(o.id, saisie) : this.service.creer({ ...saisie, medicamentNom: this.medicamentNom });
    this.envoyer(appel, () => {
      this.fermer();
      this.offres.relancer();
    });
  }

  protected changerStatut(o: Offre, statut: StatutOffre): void {
    this.envoyer(this.service.changerStatut(o.id, statut), () => this.offres.relancer());
  }

  protected supprimer(o: Offre): void {
    this.aSupprimer.set(null);
    this.envoyer(this.service.supprimer(o.id), () => this.offres.relancer());
  }

  private ouvrir(o: Offre | null): void {
    this.modifiee.set(o);
    this.medicamentNom = '';
    this.quantite = o?.quantiteDisponible ?? null;
    this.prix = o?.prixUnitaire ?? null;
    this.expiration = o?.dateExpiration ?? '';
    this.erreur.set('');
    this.formulaireOuvert.set(true);
  }

  private envoyer<T>(appel: Observable<T>, reussite: (r: T) => void): void {
    this.envoi.set(true);
    this.erreur.set('');
    appel.subscribe({
      next: (r) => {
        this.envoi.set(false);
        reussite(r);
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}