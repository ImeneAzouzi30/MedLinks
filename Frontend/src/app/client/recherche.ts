import { AuthService } from '../auth.service';
import { booleanAttribute, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { map, Observable } from 'rxjs';
import { Lieu } from '../modeles';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Bandeau } from '../partage/bandeau';
import { Carte } from '../partage/carte';
import { Dessin } from '../partage/dessin';
import { Icone } from '../partage/icone';
import { charger } from '../services/chargement';
import { badgeLieu, distance, horaires, itineraire, texteDistance } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { PositionClient } from '../services/position-client';
import { PharmacieService } from '../services/pharmacie.service';
import { AlerteStock } from './alerte-stock';
import { FormulaireRecherche } from './formulaire-recherche';
import { Substituts } from './substituts';

/** Pharmacies qui ont le médicament cherché ; sans médicament, toutes les pharmacies validées. */
@Component({
  selector: 'app-recherche',
  imports: [AlerteStock, Attente, Avis, Badge, Bandeau, Carte, Dessin, FormulaireRecherche, Icone, RouterLink, Substituts],
  template: `
    <app-bandeau [titre]="titre()" [sousTitre]="sousTitre()" />
    <div class="cadre page">
      <app-formulaire-recherche [q]="q() ?? ''" [ville]="ville() ?? ''" />

      @if (medicament(); as m) {
        <a class="choisi" [routerLink]="['/medicaments', m.id]">
          <app-dessin [forme]="m.dessin" [image]="m.image" />
          <span><strong>{{ medicaments.libelle(m.id) }}</strong>Voir la description</span>
        </a>
      }

      @if (choix(); as liste) {
        <h2>{{ medicaments.erreur() ? 'Le catalogue ne répond pas. Réessayez dans quelques minutes.' : liste.length ? 'Lequel cherchez-vous ?' : 'Vérifiez le nom ou choisissez dans la liste' }}</h2>
        <ul class="sans-puces choix">
          @for (m of liste.length ? liste : medicaments.liste; track m.id) {
            <li>
              <a routerLink="/recherche" [queryParams]="{ q: medicaments.libelle(m.id), ville: ville() }">
                <app-dessin [forme]="m.dessin" [image]="m.image" /><strong>{{ medicaments.libelle(m.id) }}</strong>
              </a>
            </li>
          }
        </ul>
      } @else if (resultats.donnees(); as liste) {
        @if (liste.length) {
          <div class="rangee outils">
            <button class="btn clair" type="button" [disabled]="ici.enCours()" (click)="ici.demander()"><app-icone nom="lieu" />{{ ici.enCours() ? 'Recherche de votre position…' : ici.position() ? 'Actualiser ma position' : 'Trier par distance' }}</button>
            <label><input type="checkbox" [checked]="ouvertes()" (change)="ouvertes.set($any($event.target).checked)" />Ouvertes maintenant</label>
            <span class="faute" role="status">{{ ici.erreur() }}</span>
          </div>
          <div class="colonnes resultats">
            <ul class="sans-puces">
              @for (p of visibles(); track p.id; let i = $index) {
                <li class="monte" [style.animation-delay.s]="min(i, 8) * 0.08">
                  <span class="numero" aria-hidden="true">{{ i + 1 }}</span>
                  <div class="infos">
                    <div class="rangee entre"><h2>{{ p.nom }}</h2><div class="rangee"><app-badge [nom]="p.ouverte ? 'OUVERTE' : 'FERMEE'" /><app-badge [nom]="badgeLieu(p)" /></div></div>
                    <p class="gris">{{ p.adresse }}, {{ p.ville }}@if (p.telephone) {<br />{{ p.telephone }}}<br />{{ horaires(p) }}@if (ici.position(); as moi) {<br /><strong>À {{ texteDistance(distance(moi, p)) }}</strong> à vol d’oiseau}</p>
                    <div class="rangee">
                      @if (auth.profil() && !auth.estFournisseur() && medicament(); as m) {
                        <a class="btn" [routerLink]="['/pharmacies', p.id]" [queryParams]="{ medicament: m.id }" [attr.aria-label]="'Réserver à ' + p.nom">Réserver ici</a>
                      } @else {
                        <a class="btn" [routerLink]="['/pharmacies', p.id]" [attr.aria-label]="'Voir la fiche de ' + p.nom">Voir la fiche</a>
                      }
                      <a class="lien" target="_blank" rel="noopener" [href]="itineraire(p)" [attr.aria-label]="'Itinéraire vers ' + p.nom + ' dans Google Maps'">Itinéraire</a>
                    </div>
                  </div>
                </li>
              } @empty {
                <li class="vide">Aucune n’est ouverte en ce moment.</li>
              }
            </ul>
            <app-carte [lieux]="visibles()" [numerotee]="true" />
          </div>
        } @else {
          @if (medicament(); as m) {
            <app-substituts [medicamentId]="m.id" [ville]="ville()" />
            <app-alerte-stock [medicamentId]="m.id">
              @if (ville()) {<a class="btn clair" routerLink="/recherche" [queryParams]="{ q: q() }">Chercher dans toutes les villes</a>}
            </app-alerte-stock>
          } @else {
            <h2>{{ ville() ? 'Essayez une autre ville' : 'Essayez plus tard' }}</h2>
            <p class="conseil">Aucune pharmacie ne correspond à cette recherche.</p>
            @if (ville()) {<a class="btn" routerLink="/recherche" [queryParams]="{ garde: garde() || null }">Chercher dans toutes les villes</a>}
          }
        }
      } @else if (resultats.erreur()) {
        <app-avis titre="La recherche ne répond pas" [texte]="resultats.erreur()">
          <button class="btn danger" type="button" (click)="resultats.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Nous vérifions les stocks" texte="Les pharmacies s’affichent dès qu’elles répondent." />
      }
    </div>
  `,
  styles: `
    app-formulaire-recherche { display: block; margin-bottom: 28px; padding: 22px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    h2 { margin: 0; font-size: 24px; overflow-wrap: anywhere; }
    .choisi { display: inline-flex; align-items: center; gap: 18px; max-width: 100%; box-sizing: border-box; margin-bottom: 24px; padding: 12px 26px 12px 14px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); color: var(--bleu); text-decoration: none; }
    .choisi span { min-width: 0; overflow-wrap: anywhere; text-decoration: underline; }
    .choisi strong { display: inline-block; width: 100%; font: 700 20px var(--titres); color: var(--nuit); }
    .outils { gap: 8px 22px; margin-bottom: 14px; }
    .outils label { display: flex; align-items: center; gap: 10px; min-height: 44px; }
    .outils input { width: 20px; height: 20px; margin: 0; accent-color: var(--bleu); }
    .resultats > ul { flex: 1 1 420px; }
    app-carte { flex: 1 1 480px; height: 520px; position: sticky; top: 20px; }
    li.monte { display: flex; gap: 14px; padding: 20px 22px; margin-bottom: 18px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    .numero { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: var(--bleu); box-shadow: var(--relief-couleur); color: #fff; font: 800 16px var(--titres); }
    .infos { flex: 1; min-width: 0; }
    .infos p { margin: 6px 0 12px; line-height: 1.5; }
    .infos .rangee { gap: 8px 14px; }
    .conseil { margin: 10px 0 20px; max-width: 620px; font-size: 18px; line-height: 1.55; }
    app-avis { max-width: 760px; }
    app-substituts { display: block; margin-bottom: 36px; }
    app-substituts:empty { display: none; }
    .choix { margin-top: 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 18px; }
    .choix a { display: flex; align-items: center; gap: 18px; padding: 16px 20px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); text-decoration: none; font: 700 20px var(--titres); color: var(--nuit); }
    @media (max-width: 600px) { app-formulaire-recherche { margin-bottom: 14px; padding: 16px; } .resultats > ul, app-carte { flex-basis: 100%; } app-carte { height: 340px; position: static; } }
  `,
})
export class Recherche {
  protected readonly auth = inject(AuthService);
  // paramètres de l'adresse : /recherche?q=…&ville=…&garde=true
  readonly q = input<string>();
  readonly ville = input<string>();
  readonly garde = input(false, { transform: booleanAttribute });

  private readonly service = inject(PharmacieService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly badgeLieu = badgeLieu;
  protected readonly itineraire = itineraire;
  protected readonly horaires = horaires;
  protected readonly distance = distance;
  protected readonly texteDistance = texteDistance;
  protected readonly min = Math.min;

  private readonly trouves = computed(() => this.medicaments.chercher(this.q() ?? ''));
  protected readonly medicament = computed(() => (this.trouves().length === 1 ? this.trouves()[0] : undefined));
  /** Nom inconnu (liste vide) ou ambigu : le client doit choisir. */
  protected readonly choix = computed(() => (this.q() && this.medicaments.pret() && !this.medicament() ? this.trouves() : undefined));

  protected readonly resultats = charger<Lieu[]>((): Observable<Lieu[]> | undefined => {
    if (this.choix() || (this.q() && !this.medicaments.pret())) return undefined;
    const m = this.medicament();
    const ville = this.ville();
    if (m) return this.service.disponibilites(m.id, ville);
    const garde = this.garde();
    return this.service
      .lister({ ville, statut: 'VALIDEE', actif: true })
      .pipe(map((l) => (garde ? l.filter((p) => p.gardeActive || p.typePharmacie === 'NUIT') : l)));
  });

  protected readonly ici = inject(PositionClient);
  protected readonly ouvertes = signal(false);
  protected readonly visibles = computed(() => {
    const moi = this.ici.position();
    const liste = (this.resultats.donnees() ?? []).filter((p) => !this.ouvertes() || p.ouverte);
    return moi ? liste.sort((a, b) => distance(moi, a) - distance(moi, b)) : liste;
  });

  protected readonly titre = computed(() => {
    const m = this.medicament();
    if (m) return this.medicaments.libelle(m.id);
    if (this.choix()) return `« ${this.q()} »`;
    return this.garde() ? 'Pharmacies de garde et de nuit' : 'Trouver un médicament';
  });

  protected readonly sousTitre = computed(() => {
    const ou = this.ville() ? ` à ${this.ville()}` : '';
    const choix = this.choix();
    if (choix) return choix.length ? `${choix.length} médicaments correspondent` : 'Aucun médicament ne porte ce nom';
    const n = this.resultats.donnees()?.length;
    if (n === undefined) return this.ville() ? `Recherche${ou}` : '';
    if (this.medicament()) {
      return n === 0 ? `Aucune pharmacie ne l’a en stock${ou}` : n === 1 ? `1 pharmacie l’a en stock${ou}` : `${n} pharmacies l’ont en stock${ou}`;
    }
    return n === 0 ? `Aucune pharmacie${ou}` : `${n} pharmacie${n > 1 ? 's' : ''}${ou}`;
  });
}