import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, map, Observable } from 'rxjs';
import { AuthService } from '../auth.service';
import { GOUVERNORATS } from '../fournisseur/formulaire-fournisseur';
import { versConnexion } from '../garde-connexion';
import { MedicineService } from '../medicine/core/medicine.service';
import { Pills } from '../medicine/shared/art';
import { Icon } from '../medicine/shared/icon';
import { Attente } from '../partage/attente';
import { EntetePage } from '../partage/entete-page';
import { Fenetre } from '../partage/fenetre';
import { charger, messageErreur } from '../services/chargement';
import { CarteOffre } from './carte-offre';
import { Offre, OffreService } from './offre.service';

/**
 * Visiteur et patient : offres solidaires. Pharmacien : offres des laboratoires.
 * Le serveur fait le tri selon le rôle.
 */
@Component({
  selector: 'app-offres',
  imports: [Attente, CarteOffre, EntetePage, Fenetre, Icon, Pills, RouterLink],
  template: `
    <div class="med-zone">
      @if (dansEspacePharmacien) {
        <app-entete-page [titre]="titre()" [sousTitre]="offres.donnees() ? triees().length + ' offre(s)' : 'Chargement…'" />
      } @else {
        <header class="banner"><div><h1>{{ titre() }}</h1><p>{{ offres.donnees() ? triees().length + ' offre(s)' : 'Chargement…' }}</p></div><app-pills /></header>
      }

      @if (message()) {<div class="panel soft" role="status">{{ message() }} <a [routerLink]="dansEspacePharmacien ? '/pharmacien/offres-reservees' : '/reservations'">Voir mes réservations</a></div>}

      <div class="toolbar">
        <input type="search" class="grow" aria-label="Nom du médicament ou du fournisseur" placeholder="Médicament ou fournisseur, puis Entrée" [value]="texte()" (change)="texte.set($any($event.target).value.trim())" />
        <select aria-label="Gouvernorat" (change)="gouvernorat.set($any($event.target).value)">
          <option value="">Tous les gouvernorats</option>
          @for (g of gouvernorats; track g) {<option [value]="g">{{ g }}</option>}
        </select>
        <select aria-label="Trier par disponibilité" (change)="tri.set($any($event.target).value)">
          <option value="">Trier par disponibilité…</option>
          <option value="croissant">Disponibilité croissante</option>
          <option value="decroissant">Disponibilité décroissante</option>
        </select>
      </div>

      @if (offres.donnees()) {
        <section class="cards">
          @for (o of triees(); track o.id) {
            <app-carte-offre [offre]="o" [catalogue]="catalogue.donnees() ?? []">
              @if (peutReserver()) {
                <button class="btn primary" type="button" [attr.aria-label]="'Réserver ' + o.medicamentNom" (click)="demander(o)"><app-icon name="cart" /> Réserver</button>
              }
            </app-carte-offre>
          } @empty {
            <p class="panel muted">Aucune offre trouvée.</p>
          }
        </section>
      } @else if (offres.erreur()) {
        <div class="panel state"><p>{{ offres.erreur() }}</p><button class="btn" type="button" (click)="offres.relancer()">Réessayer</button></div>
      } @else {
        <app-attente titre="Chargement des offres" />
      }
    </div>

    @if (choisie(); as o) {
      <app-fenetre [titre]="'Réserver ' + o.medicamentNom" (ferme)="choisie.set(null)">
        <p>{{ o.fournisseurNom }}, {{ o.quantiteDisponible }} disponibles</p>
        <label class="champ">Quantité
          <input type="number" min="1" [max]="maximum(o)" [value]="quantite()" (input)="quantite.set(+$any($event.target).value)" />
        </label>
        @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="choisie.set(null)">Annuler</button>
          <button class="btn" type="button" [disabled]="envoi()" (click)="reserver(o)">Confirmer la réservation</button>
        </div>
      </app-fenetre>
    }
  `,
})
export class Offres {
  private readonly service = inject(OffreService);
  private readonly medicaments = inject(MedicineService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  private readonly role = computed(() => (this.auth.profil() ? sessionStorage.getItem('role') : null));
  protected readonly titre = computed(() => {
    if (this.role() === 'ADMIN') return 'Offres des fournisseurs';
    return this.role()?.includes('PHARMACIE') || this.role() === 'PHARMACIEN' ? 'Offres des laboratoires' : 'Offres solidaires';
  });
  // un visiteur consulte seulement
  protected readonly peutReserver = computed(() => !!this.role() && this.role() !== 'ADMIN');

  protected readonly dansEspacePharmacien = this.router.url.startsWith('/pharmacien');
  protected readonly gouvernorats = GOUVERNORATS;
  // rempli quand on arrive de l'accueil avec « Réserver »
  protected readonly texte = signal(inject(ActivatedRoute).snapshot.queryParamMap.get('q') ?? '');
  protected readonly gouvernorat = signal('');
  protected readonly tri = signal<'' | 'croissant' | 'decroissant'>('');
  protected readonly catalogue = charger(() => this.medicaments.findAll());
  protected readonly offres = charger(() => this.chercher(this.texte(), this.gouvernorat()));
  protected readonly triees = computed(() => {
    const liste = [...(this.offres.donnees() ?? [])];
    const sens = this.tri() === 'croissant' ? 1 : this.tri() === 'decroissant' ? -1 : 0;
    return sens ? liste.sort((a, b) => sens * (a.quantiteDisponible - b.quantiteDisponible)) : liste;
  });

  protected readonly choisie = signal<Offre | null>(null);
  protected readonly quantite = signal(1);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  protected readonly message = signal('');

  /** Le texte est cherché parmi les médicaments et les fournisseurs, puis croisé avec le gouvernorat. */
  private chercher(texte: string, gouvernorat: string): Observable<Offre[]> {
    const duGouvernorat = gouvernorat ? this.service.rechercher('gouvernorat', gouvernorat) : null;
    if (!texte) return duGouvernorat ?? this.service.disponibles();
    const parTexte = forkJoin([this.service.rechercher('medicament', texte), this.service.rechercher('fournisseur', texte)])
      .pipe(map(([a, b]) => [...new Map([...a, ...b].map((o) => [o.id, o])).values()]));
    if (!duGouvernorat) return parTexte;
    return forkJoin([parTexte, duGouvernorat]).pipe(
      map(([trouvees, locales]) => trouvees.filter((o) => locales.some((l) => l.id === o.id))),
    );
  }

  /** Jusqu'au stock disponible, pour tous les rôles qui réservent. */
  protected maximum(o: Offre): number {
    return o.quantiteDisponible;
  }

  protected demander(o: Offre): void {
    if (!this.auth.profil()) {
      this.router.navigateByUrl(versConnexion(this.router, '/offres'));
      return;
    }
    this.erreur.set('');
    this.message.set('');
    this.quantite.set(1);
    this.choisie.set(o);
  }

  protected reserver(o: Offre): void {
    const q = this.quantite();
    if (!Number.isInteger(q) || q < 1 || q > this.maximum(o)) {
      this.erreur.set(`Choisissez une quantité de 1 à ${this.maximum(o)}.`);
      return;
    }
    this.envoi.set(true);
    this.erreur.set('');
    this.service.reserver(o.id, q).subscribe({
      next: () => {
        this.envoi.set(false);
        this.choisie.set(null);
        this.message.set(`Réservation enregistrée : ${q} × ${o.medicamentNom}.`);
        // la quantité diminue par RabbitMQ : relire un instant après
        setTimeout(() => this.offres.relancer(), 1500);
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}