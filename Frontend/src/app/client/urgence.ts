import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { MedicineService, errorMessage } from '../medicine/core/medicine.service';
import { Medicine, RechercheUrgente } from '../medicine/core/models';
import { Lieu } from '../modeles';
import { Badge } from '../partage/badge';
import { Bandeau } from '../partage/bandeau';
import { Icone } from '../partage/icone';
import { badgeLieu, distance, itineraire, texteDistance } from '../services/formats';
import { PharmacieService } from '../services/pharmacie.service';
import { PositionClient } from '../services/position-client';

interface Trouvee { lieu: Lieu; medicaments: Medicine[]; }
interface Reponse { medicament: Medicine; lieux: Lieu[]; substitut: RechercheUrgente | null; panne: boolean; }

/** Recherche urgente : pour un ou plusieurs médicaments, les pharmacies qui les ont en stock. */
@Component({
  selector: 'app-urgence',
  imports: [Badge, Bandeau, Icone, RouterLink],
  template: `
    <app-bandeau titre="Recherche urgente" sousTitre="Ajoutez vos médicaments, nous trouvons les pharmacies qui les ont." />
    <div class="cadre page disposition">
      <section class="panneau choix" aria-label="Vos médicaments">
        <h2>Ma liste <span class="nombre">{{ choisis().length }}</span></h2>
        <input type="search" aria-label="Ajouter un médicament" placeholder="Nom ou principe actif…" autocomplete="off"
               #saisie [value]="filtre()" (input)="filtre.set(saisie.value)" (keydown.enter)="ajouterPremier()">
        @if (filtre().trim()) {
          <ul class="suggestions">
            @for (m of suggestions(); track m.id) {
              <li>
                <button type="button" (click)="ajouter(m.id)">
                  <span><strong>{{ m.name }} {{ m.dosage }}</strong><small>{{ m.activeIngredient }}</small></span>
                  <span class="plus">{{ m.status === 'ACTIVE' ? '+ Ajouter' : 'Retiré · + Ajouter' }}</span>
                </button>
              </li>
            } @empty { <li class="vide">Aucun médicament trouvé.</li> }
          </ul>
        }
        @if (selection().length) {
          <ul class="selection">
            @for (m of selection(); track m.id) {
              <li>
                <span>{{ m.name }} {{ m.dosage }}@if (m.status !== 'ACTIVE') { <small>retiré</small> }</span>
                <button type="button" [attr.aria-label]="'Enlever ' + m.name" (click)="enlever(m.id)">×</button>
              </li>
            }
          </ul>
          <button class="btn clair" type="button" (click)="vider()">Vider la liste</button>
        } @else {
          <p class="gris">Tapez un nom ci-dessus pour composer votre liste.</p>
        }
        <button class="btn nuit" type="button" [disabled]="enCours() || !choisis().length" (click)="chercher()">
          {{ enCours() ? 'Recherche…' : 'Trouver les pharmacies' }}
        </button>
        <p role="alert">{{ erreur() }}</p>
        @if (ici.erreur()) { <p class="gris">Position refusée : les distances ne sont pas affichées.</p> }
      </section>

      <section class="resultats" aria-live="polite">
        @if (reponses(); as liste) {
          <header>
            <h2>{{ affichables().length }} pharmacie{{ affichables().length > 1 ? 's' : '' }}</h2>
            <label><input type="checkbox" [checked]="ouvertesSeules()" (change)="ouvertesSeules.set(!ouvertesSeules())"> Ouvertes maintenant</label>
          </header>

          @for (p of affichables().slice(0, limite()); track p.lieu.id; let premier = $first) {
            <article class="panneau pharmacie monte" [class.meilleure]="premier">
              <div class="tete">
                <div>
                  @if (premier) { <span class="ruban">Meilleur choix</span> }
                  <h3>{{ p.lieu.nom }}</h3>
                  <span class="gris">{{ p.lieu.adresse }}, {{ p.lieu.ville }}</span>
                </div>
                <div class="score" [class.complet]="p.medicaments.length === liste.length">
                  <strong>{{ p.medicaments.length }}/{{ liste.length }}</strong><small>en stock</small>
                </div>
              </div>
              <div class="rangee">
                <app-badge [nom]="p.lieu.ouverte ? 'OUVERTE' : 'FERMEE'" /><app-badge [nom]="badgeLieu(p.lieu)" />
                @if (ici.position(); as moi) { <span class="distance"><app-icone nom="lieu" />{{ texteDistance(distance(moi, p.lieu)) }}</span> }
              </div>
              <ul class="stock">
                @for (r of liste; track r.medicament.id) {
                  <li [class.absent]="!p.medicaments.includes(r.medicament)">
                    <span aria-hidden="true">{{ p.medicaments.includes(r.medicament) ? '✓' : '—' }}</span>
                    {{ r.medicament.name }} {{ r.medicament.dosage }}@if (!p.medicaments.includes(r.medicament)) { <small>non disponible</small> }
                  </li>
                }
              </ul>
              <div class="actions">
                <a class="btn" [routerLink]="['/pharmacies', p.lieu.id]">Voir la fiche</a>
                <a class="btn clair" target="_blank" rel="noopener" [href]="itineraire(p.lieu)">Itinéraire</a>
              </div>
            </article>
          } @empty {
            <p class="panneau">Aucune pharmacie{{ ouvertesSeules() ? ' ouverte' : '' }} n'a ces médicaments en stock.</p>
          }
          @if (affichables().length > limite()) {
            <button class="btn clair plus-de" type="button" (click)="limite.set(limite() + 5)">Voir plus de pharmacies</button>
          }

          @for (r of liste; track r.medicament.id) {
            @if (r.panne) {
              <p class="panneau alerte">{{ r.medicament.name }} : la recherche ne répond pas. Réessayez.</p>
            } @else if (r.substitut; as s) {
              <div class="panneau alerte">
                <strong>{{ r.medicament.name }} {{ r.medicament.dosage }}</strong>
                <span>{{ s.message }}</span>
                @if (s.pharmacie; as p) {
                  <span>{{ s.medicament }}@if (s.ordonnanceRequise) { (sur ordonnance)} : {{ p.nom }}, {{ p.ville }}</span>
                  <a class="btn clair" [routerLink]="['/pharmacies', p.id]">Voir la fiche</a>
                }
              </div>
            }
          }
        } @else {
          <div class="panneau attente">
            <app-icone nom="croix" />
            <p>{{ enCours() ? 'Recherche en cours…' : 'Vos résultats apparaîtront ici.' }}</p>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .disposition { display: grid; grid-template-columns: minmax(280px, 360px) minmax(0, 1fr); gap: 24px; align-items: start; }
    .panneau { display: flex; flex-direction: column; gap: 12px; padding: 22px; border-radius: 24px; background: var(--pate); box-shadow: var(--relief); }
    .choix { position: sticky; top: 16px; }
    h2 { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 22px; }
    h3 { margin: 0 0 2px; font-size: 20px; }
    ul { list-style: none; margin: 0; padding: 0; }
    p { margin: 0; }
    .nombre { min-width: 28px; padding: 2px 8px; border-radius: 99px; background: var(--bleu); color: #fff; font-size: 14px; text-align: center; }
    input[type=search] { min-height: 46px; padding: 0 14px; border: 1.5px solid var(--contour); border-radius: 14px; font: inherit; }
    .suggestions { max-height: 260px; overflow-y: auto; border-radius: 14px; background: #fff; box-shadow: var(--relief-petit); }
    .suggestions button { display: flex; justify-content: space-between; align-items: center; gap: 10px; width: 100%; padding: 10px 14px; border: 0; border-bottom: 1px solid #e3eef6; background: none; text-align: left; font: inherit; cursor: pointer; }
    .suggestions button:hover, .suggestions button:focus-visible { background: #ddf3fa; }
    small { display: block; color: #5d6b80; font-size: 12px; }
    .plus { flex: none; color: var(--fonce); font-size: 13px; font-weight: 700; }
    .vide { padding: 12px 14px; }
    .selection { display: flex; flex-direction: column; gap: 6px; max-height: 280px; overflow-y: auto; }
    .selection li { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 6px 6px 6px 14px; border-radius: 12px; background: #fff; font-weight: 700; }
    .selection button { width: 32px; height: 32px; border: 0; border-radius: 50%; background: #eef4f9; font-size: 18px; cursor: pointer; }
    p[role=alert] { color: var(--rouge); }
    p[role=alert]:empty { display: none; }
    .resultats { display: flex; flex-direction: column; gap: 16px; }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    header label { display: flex; align-items: center; gap: 8px; font-weight: 700; }
    .meilleure { border: 2px solid var(--bleu); }
    .ruban { display: inline-block; margin-bottom: 6px; padding: 3px 10px; border-radius: 99px; background: var(--bleu); color: #fff; font-size: 12px; font-weight: 700; }
    .tete { display: flex; justify-content: space-between; gap: 14px; overflow-wrap: anywhere; }
    .score { flex: none; align-self: start; min-width: 72px; padding: 8px 12px; border-radius: 16px; background: #fff0d2; text-align: center; }
    .score.complet { background: #dcf5e7; }
    .score strong { font-size: 22px; }
    .distance { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; color: var(--fonce); }
    .stock { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 6px; max-height: 190px; overflow-y: auto; }
    .stock li { padding: 8px 12px; border-radius: 12px; background: #fff; }
    .stock li > span { margin-right: 6px; color: #0a7a4b; font-weight: 800; }
    .stock li.absent { opacity: 0.6; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .alerte { border-left: 6px solid #d98a00; }
    .plus-de { align-self: center; }
    .attente { align-items: center; padding: 48px 22px; text-align: center; color: var(--fonce); }
    @media (max-width: 820px) {
      .disposition { grid-template-columns: minmax(0, 1fr); }
      .choix { position: static; }
    }
  `,
})
export class Urgence {
  private readonly api = inject(MedicineService);
  private readonly pharmacieService = inject(PharmacieService);
  protected readonly ici = inject(PositionClient);
  protected readonly badgeLieu = badgeLieu;
  protected readonly distance = distance;
  protected readonly texteDistance = texteDistance;
  protected readonly itineraire = itineraire;

  private readonly medicaments = signal<Medicine[]>([]);
  protected readonly filtre = signal('');
  protected readonly choisis = signal<number[]>([]);
  protected readonly reponses = signal<Reponse[] | null>(null);
  protected readonly erreur = signal('');
  protected readonly enCours = signal(false);

  protected readonly ouvertesSeules = signal(false);
  protected readonly limite = signal(5);

  protected readonly selection = computed(() => this.medicaments().filter((m) => this.choisis().includes(m.id)));
  protected readonly suggestions = computed(() => {
    const texte = this.filtre().trim().toLowerCase();
    return this.medicaments()
      .filter((m) => !this.choisis().includes(m.id) && `${m.name} ${m.activeIngredient}`.toLowerCase().includes(texte))
      .slice(0, 8);
  });

  /** Ouvertes d'abord, puis celles qui ont le plus de médicaments, puis les plus proches. */
  protected readonly pharmacies = computed(() => {
    const parId = new Map<number, Trouvee>();
    for (const r of this.reponses() ?? []) {
      for (const lieu of r.lieux) {
        const trouvee = parId.get(lieu.id) ?? { lieu, medicaments: [] };
        trouvee.medicaments.push(r.medicament);
        parId.set(lieu.id, trouvee);
      }
    }
    const moi = this.ici.position();
    return [...parId.values()].sort((a, b) =>
      Number(b.lieu.ouverte) - Number(a.lieu.ouverte)
      || b.medicaments.length - a.medicaments.length
      || (moi ? distance(moi, a.lieu) - distance(moi, b.lieu) : 0));
  });

  constructor() {
    this.api.findAll().subscribe({
      next: (l) => this.medicaments.set(l),
      error: (e) => this.erreur.set(errorMessage(e)),
    });
    // la position est demandée au navigateur, sans saisie
    this.ici.demander();
  }

  protected readonly affichables = computed(() =>
    this.pharmacies().filter((p) => !this.ouvertesSeules() || p.lieu.ouverte));

  protected ajouter(id: number) {
    this.choisis.update((l) => [...l, id]);
    this.filtre.set('');
    this.reponses.set(null);
  }

  protected ajouterPremier() {
    const premier = this.suggestions()[0];
    if (this.filtre().trim() && premier) this.ajouter(premier.id);
  }

  protected enlever(id: number) {
    this.choisis.update((l) => l.filter((x) => x !== id));
    this.reponses.set(null);
  }

  protected vider() {
    this.choisis.set([]);
    this.reponses.set(null);
  }

  protected chercher() {
    this.erreur.set('');
    this.reponses.set(null);
    this.enCours.set(true);
    this.limite.set(5);
    const demandes = this.medicaments().filter((m) => this.choisis().includes(m.id)).map((m) => this.chercherUn(m));
    const liste = this.choisis();
    forkJoin(demandes).subscribe((r) => {
      if (liste === this.choisis()) this.reponses.set(r);
      this.enCours.set(false);
    });
  }

  /** Médicament retiré ou sans pharmacie ouverte : le serveur propose un substitut. */
  private chercherUn(medicament: Medicine): Observable<Reponse> {
    const moi = this.ici.position() ?? { latitude: 36.8, longitude: 10.18 };
    const lieux$ = medicament.status === 'ACTIVE' ? this.pharmacieService.disponibilites(medicament.id) : of<Lieu[]>([]);
    return lieux$.pipe(
      switchMap((lieux) => {
        if (lieux.some((l) => l.ouverte)) return of<Reponse>({ medicament, lieux, substitut: null, panne: false });
        return this.api.rechercheUrgente(medicament.id, moi.latitude, moi.longitude).pipe(
          map((substitut): Reponse => ({ medicament, lieux, substitut, panne: false })),
        );
      }),
      catchError(() => of<Reponse>({ medicament, lieux: [], substitut: null, panne: true })),
    );
  }
}
