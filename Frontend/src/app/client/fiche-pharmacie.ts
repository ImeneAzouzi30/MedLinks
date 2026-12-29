import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, ElementRef, inject, input, linkedSignal, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { versConnexion } from '../garde-connexion';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Bandeau } from '../partage/bandeau';
import { Carte } from '../partage/carte';
import { Chute, Piece } from '../partage/chute';
import { Dessin } from '../partage/dessin';
import { Fenetre } from '../partage/fenetre';
import { Icone } from '../partage/icone';
import { allerALaFaute, entierPositif } from '../partage/saisie';
import { ChoixOrdonnance } from './choix-ordonnance';
import { MedicineService } from '../medicine/core/medicine.service';
import { charger, messageErreur } from '../services/chargement';
import { horaires, itineraire } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { LIGNES_MAX, PanierService, QUANTITE_MAX } from '../services/panier.service';
import { PharmacieService } from '../services/pharmacie.service';
import { ReservationService } from '../services/reservation.service';

/** Fiche d'une pharmacie : ajout au panier, ou réservation d'un seul médicament. */
@Component({
  selector: 'app-fiche-pharmacie',
  imports: [Attente, Avis, Badge, Bandeau, Carte, ChoixOrdonnance, Chute, Dessin, Fenetre, FormsModule, Icone, RouterLink],
  template: `
    @if (visible(); as p) {
      <app-bandeau [titre]="p.nom" [sousTitre]="p.adresse + ', ' + p.ville" />
      <div class="cadre page colonnes">
        <section class="bloc">
          @if (auth.estFournisseur()) {
            <h2>Pharmacie</h2>
            <p>Les comptes fournisseur ne réservent pas de médicaments.</p>
            <a class="lien" routerLink="/recherche">Voir les autres pharmacies</a>
          } @else if (!p.actif) {
            <h2>Réservation fermée</h2>
            <p>Cette pharmacie ne prend pas de réservations pour le moment.</p>
            <a class="lien" routerLink="/recherche">Voir les autres pharmacies</a>
          } @else {
            @if (choisi(); as m) {
              @if (!epuise()) {<div class="boites"><app-chute [pieces]="boites()" [largeur]="300" [hauteur]="96" cadrage="xMinYMax meet" /></div>}
              <a class="medicament" [routerLink]="['/medicaments', m.id]">
                <app-dessin [forme]="m.dessin" [image]="m.image" />
                <h2>{{ medicaments.libelle(m.id) }}</h2>
              </a>
              <p>{{ m.forme }}, {{ m.surOrdonnance ? 'sur ordonnance' : 'sans ordonnance' }}. <a [routerLink]="['/medicaments', m.id]">Voir la description</a></p>
              @if (auth.profil() && m.surOrdonnance && !epuise()) {<app-choix-ordonnance [noms]="medicaments.libelle(m.id)" [manque]="ordonnanceManque() && !ordonnance()" [ordonnance]="ordonnance()" (ordonnanceChange)="joindre($event)" />}
            } @else {
              <h2>{{ auth.profil() ? 'Réserver un médicament' : 'Disponibilité' }}</h2>
            }
            <form class="formulaire" (ngSubmit)="ajouter(p.nom)">
              <label class="champ entier">Médicament
                  <select name="m" [ngModel]="choisi()?.id" (ngModelChange)="choisir($event)" [attr.aria-invalid]="tente() && !choisi()">
                    @for (m of proposes(); track m.id) {
                      <option [ngValue]="m.id">{{ medicaments.libelle(m.id) }}{{ epuise() && m.id === choisi()?.id ? ' (rupture)' : '' }}</option>
                    }
                  </select>
                  @if (tente() && !choisi()) {<span class="faute">Choisissez un médicament.</span>}
                </label>
              @if (epuise()) {
                <div class="entier rupture" role="status">
                  <strong>En rupture dans cette pharmacie</strong>
                  @if (equivalents().length) {
                    <p>Équivalents en stock ici, à choisir avec l’avis du pharmacien :</p>
                    <div class="rangee">
                      @for (id of equivalents(); track id) {<button class="btn clair" type="button" (click)="choisir(id)">{{ medicaments.libelle(id) }}</button>}
                    </div>
                  }
                </div>
                <a class="btn large" routerLink="/recherche" [queryParams]="{ q: medicaments.libelle(choisi()!.id) }">Chercher dans les autres pharmacies</a>
              } @else if (!auth.profil()) {
                <a class="lien entier" routerLink="/connexion" [queryParams]="{ retour: '/pharmacies/' + p.id }">Se connecter</a>
              } @else {
              <label class="champ entier">Nombre de {{ choisi()?.unite ?? 'boîte' }}s
                <input name="n" type="number" inputmode="numeric" min="1" [max]="maximum" step="1" [ngModel]="quantite()" (ngModelChange)="changerQuantite($event)" [attr.aria-invalid]="tente() && !quantiteValide()" />
                @if (tente() && !quantiteValide()) {<span class="faute">Écrivez un nombre entier, de 1 à {{ maximum }}.</span>}
              </label>
              @if (erreur(); as e) {
                <app-avis class="entier" [titre]="e.titre" [texte]="e.texte" />
              }
              <button class="btn large" [disabled]="envoi()"><app-icone nom="panier" />{{ dejaDansPanier() ? 'Changer la quantité' : 'Ajouter au panier' }}</button>
              @if (!lignes().length) {
                <button class="btn clair large" type="button" [disabled]="envoi()" (click)="reserver()">{{ envoi() ? 'Envoi…' : 'Réserver tout de suite' }}</button>
              }
              }
            </form>
            @if (lignes().length) {
              <div class="contenu" role="status">
                <h3>Dans votre panier</h3>
                <ul class="sans-puces">
                  @for (l of lignes(); track l.medicamentId) {<li>{{ medicaments.libelle(l.medicamentId) }}, {{ medicaments.quantite(l.medicamentId, l.quantite) }}</li>}
                </ul>
                <a class="btn nuit large" routerLink="/panier">Voir le panier et réserver</a>
              </div>
            }
            @if (auth.profil() && !epuise()) {<p class="suite">Le pharmacien vérifie votre demande, puis met les boîtes de côté. Après sa confirmation, vous avez 3&nbsp;heures d’ouverture pour venir. Vous pouvez annuler jusqu’au retrait, et demander aussi à d’autres pharmacies.</p>}
            @if (!p.ouverte && !epuise()) {<p class="suite"><strong>Fermée en ce moment.</strong> Le pharmacien verra votre demande à l’ouverture : {{ horaires(p) }}.</p>}
            @if (!epuise() && choisi(); as m) {
              <a class="lien" routerLink="/recherche" [queryParams]="{ q: medicaments.libelle(m.id) }">Voir les autres pharmacies</a>
            }
          }
        </section>
        <section class="lieu">
          <app-carte [lieux]="[p]" />
          <div class="rangee entre">
            <div>
              <strong>{{ p.adresse }}, {{ p.ville }}</strong>
              <div class="rangee">
                @if (p.gardeActive) {<app-badge nom="GARDE" />}
                <app-badge [nom]="p.typePharmacie" />
                <app-badge [nom]="p.ouverte ? 'OUVERTE' : 'FERMEE'" />
                <span class="gris">{{ horaires(p) }}@if (p.gardeActive) {. {{ p.libelle }}}</span>
              </div>
            </div>
            <div class="rangee">
              <a class="btn clair" target="_blank" rel="noopener" [href]="itineraire(p)"><app-icone nom="route" />Ouvrir dans Google Maps</a>
              @if (p.telephone) {
                <a class="btn clair" [href]="'tel:' + p.telephone" [attr.aria-label]="'Appeler le ' + p.telephone"><app-icone nom="tel" />{{ p.telephone }}</a>
              }
            </div>
          </div>
        </section>
      </div>
      @if (autrePanier(); as autre) {
        <app-fenetre titre="Commencer un nouveau panier ?" (ferme)="autrePanier.set(undefined)">
          <p>Votre panier contient déjà des médicaments de {{ autre }}. Un panier ne concerne qu’une seule pharmacie : le code est présenté à un seul comptoir.</p>
          <div class="actions-fenetre">
            <a class="btn clair" routerLink="/panier">Voir mon panier</a>
            <button class="btn" type="button" (click)="mettre(p.nom)">Vider et commencer ici</button>
          </div>
        </app-fenetre>
      }
    } @else if (pharmacie.donnees()) {
      <div class="cadre page">
        <app-avis titre="Pharmacie indisponible" texte="Cette pharmacie n’est pas disponible sur MedLinks.">
          <a class="btn danger" routerLink="/recherche">Voir les pharmacies</a>
        </app-avis>
      </div>
    } @else if (pharmacie.erreur()) {
      <div class="cadre page">
        <app-avis titre="Pharmacie indisponible" [texte]="pharmacie.erreur()">
          <button class="btn danger" type="button" (click)="pharmacie.relancer()">Réessayer</button>
          <a class="btn danger-clair" routerLink="/recherche">Voir les pharmacies</a>
        </app-avis>
      </div>
    } @else {
      <div class="cadre page"><app-attente titre="Ouverture de la fiche" /></div>
    }
  `,
  styles: `
    .bloc { flex: 2 1 340px; overflow: hidden; }
    .lieu { flex: 3 1 500px; }
    .boites { height: 96px; margin-bottom: 14px; }
    h2 { margin: 0 0 14px; font-size: 28px; }
    .medicament { display: flex; align-items: center; gap: 16px; margin-bottom: 12px; color: inherit; text-decoration: none; }
    .medicament h2 { min-width: 0; margin: 0; overflow-wrap: anywhere; }
    .bloc p { margin: 6px 0 20px; line-height: 1.55; }
    .bloc .suite { margin: 16px 0 6px; }
    .entier { flex: 1 1 100%; }
    .bloc .ordonnance { padding: 12px 16px; border-radius: 22px; background: var(--pate); box-shadow: var(--relief-petit); }
    .rupture { box-sizing: border-box; padding: 16px 18px; border-radius: 22px; background: #fde0df; box-shadow: var(--relief-petit); color: #7a1414; }
    .rupture strong { font-family: var(--titres); font-size: 18px; }
    .rupture p { margin: 6px 0 12px; }
    .contenu { margin-top: 20px; padding: 20px; border-radius: 28px; background: var(--pate); box-shadow: var(--relief-petit); }
    .contenu h3 { margin: 0 0 6px; font-size: 18px; }
    .contenu li { padding: 3px 0; }
    .contenu .btn { margin-top: 12px; }
    .lieu > .rangee { margin-top: 18px; gap: 14px; }
    .lieu strong { display: block; margin-bottom: 8px; font-size: 18px; color: var(--nuit); }
    .lieu .btn { padding-inline: 18px; }
    @media (max-width: 600px) { .bloc, .lieu { flex-basis: 100%; } .lieu app-carte { height: 280px; } }
  `,
})
export class FichePharmacie {
  readonly id = input.required({ transform: numberAttribute });
  readonly medicament = input<string>();

  private readonly pharmacies = inject(PharmacieService);
  private readonly reservations = inject(ReservationService);
  private readonly catalogue = inject(MedicineService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly itineraire = itineraire;
  protected readonly horaires = horaires;

  protected readonly pharmacie = charger(() => this.pharmacies.get(this.id()));
  /** Un client ne voit que les pharmacies validées, même avec l'adresse directe de la page. */
  protected readonly visible = computed(() => {
    const p = this.pharmacie.donnees();
    return p?.statut === 'VALIDEE' ? p : undefined;
  });
  private readonly medicamentId = linkedSignal<number | undefined>(() => Number(this.medicament()) || undefined);
  protected readonly choisi = computed(() => {
    const id = this.medicamentId();
    return id ? this.medicaments.get(id) : undefined;
  });
  protected readonly quantite = signal<number | null>(1);
  protected readonly tente = signal(false);
  protected readonly ordonnance = signal<string | undefined>(undefined);
  protected readonly ordonnanceManque = signal(false);
  protected readonly maximum = QUANTITE_MAX;
  protected readonly quantiteValide = computed(() => entierPositif(this.quantite(), 1) && this.quantite()! <= QUANTITE_MAX);

  private readonly panier = inject(PanierService);
  /** Lignes du panier, seulement s'il est de cette pharmacie. */
  protected readonly lignes = computed(() => {
    const c = this.panier.contenu();
    return c?.pharmacieId === this.id() ? c.lignes : [];
  });
  protected readonly dejaDansPanier = computed(() => this.lignes().some((l) => l.medicamentId === this.medicamentId()));
  /** Nom de l'autre pharmacie, quand il faut choisir entre deux paniers. */
  protected readonly autrePanier = signal<string | undefined>(undefined);

  private readonly stocks = charger(() => this.pharmacies.stocks(this.id()), 30_000);
  /** Ce que la pharmacie a en stock, et le médicament déjà choisi ; tout si le stock est illisible. */
  protected readonly proposes = computed(() => {
    const stocks = this.stocks.donnees();
    const choisi = this.medicamentId();
    return stocks
      ? this.medicaments.liste.filter((m) => m.id === choisi || stocks.some((s) => s.medicamentId === m.id && s.quantite > 0))
      : this.medicaments.liste;
  });
  /** Le stock a répondu et cette pharmacie n'a plus le médicament choisi. */
  protected readonly epuise = computed(() => {
    const id = this.medicamentId();
    return !!id && !!this.stocks.donnees() && !this.enStock(id);
  });
  private readonly alternatives = charger(() => (this.epuise() ? this.catalogue.alternatives(this.medicamentId()!) : undefined));
  protected readonly equivalents = computed(() =>
    (this.alternatives.donnees() ?? []).map((a) => a.alternativeId)
      .filter((id) => this.enStock(id) && this.medicaments.liste.some((m) => m.id === id)));

  private enStock(id: number): boolean {
    return !!this.stocks.donnees()?.some((s) => s.medicamentId === id && s.quantite > 0);
  }

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal<{ titre: string; texte: string } | undefined>(undefined);

  /** Une boîte tombe à chaque unité demandée, six au plus. */
  protected readonly boites = computed<Piece[]>(() => {
    const m = this.choisi();
    const n = Math.min(6, Math.max(0, Math.trunc(this.quantite() ?? 0)));
    return m ? Array.from({ length: n }, (_, i) => ({
      forme: m.dessin, x: 30 + i * 48, y: 62, angle: [-5, 4, -3, 5, -4, 3][i], taille: 0.55,
    })) : [];
  });

  protected choisir(id: number): void {
    this.medicamentId.set(id);
    this.quantite.set(this.panier.quantite(this.id(), id) || 1);
    // celle déjà jointe dans le panier, sinon la dernière choisie sur cette page
    this.ordonnance.update((o) => this.panier.ordonnance(this.id(), id) ?? o);
    this.erreur.set(undefined);
  }

  protected changerQuantite(n: number | null): void {
    this.quantite.set(n);
    this.erreur.set(undefined);
  }

  /** Le médicament choisi si la saisie est correcte ; sinon la faute est montrée. */
  private saisie(): number | undefined {
    const m = this.choisi();
    this.tente.set(true);
    this.erreur.set(undefined);
    if (!m || !this.quantiteValide()) {
      allerALaFaute(this.hote.nativeElement);
      return undefined;
    }
    const reste = this.stocks.donnees()?.find((s) => s.medicamentId === m.id)?.quantite;
    if (this.stocks.donnees() && (reste ?? 0) < this.quantite()!) {
      this.erreur.set({
        titre: 'Stock insuffisant',
        texte: reste ? `Il ne reste que ${this.medicaments.quantite(m.id, reste)} dans cette pharmacie.` : 'Cette pharmacie n’a plus ce médicament.',
      });
      return undefined;
    }
    return m.id;
  }

  protected ajouter(nom: string): void {
    if (!this.saisie()) return;
    const c = this.panier.contenu();
    if (c && c.pharmacieId !== this.id()) this.autrePanier.set(c.pharmacieNom);
    else if (!this.dejaDansPanier() && this.lignes().length >= LIGNES_MAX) {
      this.erreur.set({ titre: 'Panier plein', texte: `Un panier contient ${LIGNES_MAX} médicaments au plus.` });
    } else this.mettre(nom);
  }

  protected mettre(nom: string): void {
    this.panier.mettre(this.id(), nom, this.medicamentId()!, this.quantite()!,
      this.choisi()?.surOrdonnance ? this.ordonnance() : undefined);
    this.autrePanier.set(undefined);
    this.medicamentId.set(undefined);
    this.quantite.set(1);
    this.tente.set(false);
  }

  /** Le message « Ordonnance manquante » n'a plus lieu d'être. */
  protected joindre(id: string | undefined): void {
    this.ordonnance.set(id);
    this.erreur.set(undefined);
  }

  protected reserver(): void {
    const medicamentId = this.saisie();
    if (!medicamentId || this.envoi()) return;
    if (!this.auth.estConnecte()) {
      this.router.navigateByUrl(versConnexion(this.router, `/pharmacies/${this.id()}?medicament=${medicamentId}`));
      return;
    }
    if (this.choisi()?.surOrdonnance && !this.ordonnance()) {
      this.ordonnanceManque.set(true);
      this.erreur.set({ titre: 'Ordonnance manquante', texte: `Joignez votre ordonnance pour réserver ${this.medicaments.libelle(medicamentId)}.` });
      return;
    }
    this.envoi.set(true);
    this.reservations.creer(this.id(), [{ medicamentId, quantite: this.quantite()!, ordonnanceId: this.ordonnance() }]).subscribe({
      next: () => this.router.navigate(['/reservations']),
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(this.expliquer(e));
      },
    });
  }

  private expliquer(e: unknown): { titre: string; texte: string } {
    const statut = e instanceof HttpErrorResponse ? e.status : 0;
    // l'ordonnance aussi peut être introuvable
    if (statut === 404 && !this.ordonnance()) {
      return { titre: 'Médicament absent', texte: 'Cette pharmacie ne propose pas ce médicament.' };
    }
    return { titre: 'Réservation non envoyée', texte: this.medicaments.nommer(messageErreur(e)) };
  }
}