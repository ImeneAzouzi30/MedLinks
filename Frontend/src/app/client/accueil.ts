import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avis } from '../partage/avis';
import { Badge } from '../partage/badge';
import { Dessin } from '../partage/dessin';
import { Icone } from '../partage/icone';
import { SceneGelule } from '../partage/scene-gelule';
import { charger } from '../services/chargement';
import { badgeLieu } from '../services/formats';
import { MedicamentService } from '../services/medicament.service';
import { PharmacieService } from '../services/pharmacie.service';
import { FormulaireRecherche } from './formulaire-recherche';

@Component({
  selector: 'app-accueil',
  imports: [Avis, Badge, Dessin, FormulaireRecherche, Icone, RouterLink, SceneGelule],
  template: `
    <section class="heros">
      <div class="cadre">
        <div class="recherche">
          <h1>Votre médicament est dans quelle pharmacie&nbsp;?</h1>
          <p>Cherchez, réservez, puis retirez sur place.</p>
          <app-formulaire-recherche />
        </div>
        <app-scene-gelule />
      </div>
    </section>

    <section class="cadre rubrique">
      <div class="intro">
        <h2>De garde et de nuit</h2>
        <p>Les pharmacies à appeler quand la vôtre est fermée.</p>
        <a class="btn clair" routerLink="/recherche" [queryParams]="{ garde: true }"><app-icone nom="lieu" />Voir sur la carte</a>
      </div>
      <div class="contenu">
        @if (gardes(); as liste) {
          <ul class="sans-puces">
            @for (p of liste; track p.id) {
              <li class="garde">
                <div><h3>{{ p.nom }}</h3><span class="gris">{{ p.adresse }}, {{ p.ville }}</span></div>
                <app-badge [nom]="badgeLieu(p)" />
                <a class="btn clair" [routerLink]="['/pharmacies', p.id]" [attr.aria-label]="'Voir la fiche de ' + p.nom">Voir la fiche</a>
              </li>
            } @empty {
              <li class="vide">Aucune pharmacie de garde ou de nuit en ce moment.</li>
            }
          </ul>
        } @else if (pharmacies.erreur()) {
          <app-avis titre="Liste indisponible" [texte]="pharmacies.erreur()">
            <button class="btn danger" type="button" (click)="pharmacies.relancer()">Réessayer</button>
          </app-avis>
        } @else {
          <p class="vide" role="status">Chargement des pharmacies…</p>
        }
      </div>
    </section>

    <section class="brume">
      <div class="cadre rubrique">
        <div class="intro">
          <h2>Médicaments</h2>
          <p>Choisissez-en un pour voir les pharmacies qui l’ont.</p>
        </div>
        <ul class="contenu sans-puces grille">
          @for (m of medicaments.liste; track m.id) {
            <li>
              <a routerLink="/recherche" [queryParams]="{ q: medicaments.libelle(m.id) }">
                @if (m.image) { <img [src]="m.image" [alt]="m.nom" width="72" height="72" style="object-fit:contain;border-radius:14px" /> } @else { <app-dessin [forme]="m.dessin" /> }
                <span><strong>{{ m.nom }}</strong><span class="gris">{{ m.forme }}, {{ m.dosage }}</span></span>
              </a>
            </li>
          } @empty {
            <li>{{ medicaments.erreur() ? 'Le service des médicaments est indisponible.' : 'Aucun médicament enregistré pour le moment.' }}</li>
          }
        </ul>
      </div>
    </section>

    <!-- ===== SECTION ORDONNANCES (MS4) ===== -->
    <section class="cadre rubrique">
      <div class="intro">
        <h2>Ordonnances</h2>
        <p>Déposez votre ordonnance en ligne et suivez sa validation par votre pharmacien.</p>
        <a class="btn clair" routerLink="/ordonnances"><app-icone nom="document" />Mes ordonnances</a>
      </div>
      <div class="contenu ordo-contenu">
        <div class="ordo-etape">
          <div class="ordo-num">1</div>
          <div><strong>Déposez votre ordonnance</strong><p>Téléversez le document signé par votre médecin.</p></div>
        </div>
        <div class="ordo-etape">
          <div class="ordo-num">2</div>
          <div><strong>Un pharmacien la vérifie</strong><p>Votre pharmacien examine et valide ou refuse l'ordonnance.</p></div>
        </div>
        <div class="ordo-etape">
          <div class="ordo-num">3</div>
          <div><strong>Retirez vos médicaments</strong><p>Présentez-vous avec votre ordonnance validée.</p></div>
        </div>
      </div>
    </section>
  `,
  styles: `
    .heros { width: calc(100% - 32px); max-width: 1240px; box-sizing: border-box; margin: 18px auto 0; border-radius: 48px; background: #cfeefa; box-shadow: var(--relief); overflow: hidden; }
    .heros .cadre { padding-top: 28px; display: flex; flex-wrap: wrap; align-items: center; gap: 24px 32px; }
    .recherche { flex: 1 1 520px; min-width: 0; padding: 28px 0 40px; }
    app-scene-gelule { flex: 1 1 520px; min-width: 0; }
    h1 { margin: 0; font-size: clamp(40px, 5vw, 68px); line-height: 1.02; letter-spacing: -0.02em; }
    .recherche p { margin: 20px 0 28px; font-size: 20px; color: var(--nuit); }
    app-formulaire-recherche { display: block; padding: 22px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    .rubrique { padding-block: 76px; display: flex; flex-wrap: wrap; gap: 28px 64px; }
    .brume { background: #d3ecf7; }
    .intro { flex: 1 1 280px; }
    .intro h2 { margin: 0; font-size: 36px; line-height: 1.1; }
    .intro p { margin: 10px 0 20px; font-size: 18px; line-height: 1.5; color: var(--gris); }
    .contenu { flex: 2 1 480px; min-width: 0; }
    .garde { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; padding: 18px 24px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); }
    .garde + .garde { margin-top: 16px; }
    .garde > div { flex: 1 1 220px; min-width: 0; overflow-wrap: anywhere; }
    h3 { margin: 0 0 2px; font-size: 22px; }
    .grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 18px; align-content: start; }
    .grille a { display: flex; align-items: center; gap: 18px; padding: 16px 20px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); text-decoration: none; color: var(--texte); transition: transform 0.28s var(--rebond); }
    @media (hover: hover) { .grille a:hover { transform: translateY(-4px); } }
    .grille a:active { transform: scale(0.97); }
    .grille strong { display: block; font: 700 22px var(--titres); color: var(--nuit); }
    @media (max-width: 600px) { :is(.recherche, app-scene-gelule, .contenu) { flex-basis: 100%; } .rubrique { padding-block: 52px; } }
    /* Ordonnances section */
    .ordo-contenu { display: flex; flex-direction: column; gap: 18px; }
    .ordo-etape { display: flex; align-items: flex-start; gap: 18px; padding: 20px 24px; border-radius: 28px; background: var(--pate); box-shadow: var(--relief); }
    .ordo-num { flex: none; width: 40px; height: 40px; border-radius: 50%; background: var(--bleu); color: #fff; font: 700 18px var(--titres); display: flex; align-items: center; justify-content: center; }
    .ordo-etape strong { display: block; font-size: 17px; margin-bottom: 4px; }
    .ordo-etape p { margin: 0; color: var(--gris); font-size: 15px; line-height: 1.5; }
  `,
})
export class Accueil {
  private readonly service = inject(PharmacieService);
  protected readonly medicaments = inject(MedicamentService);
  protected readonly badgeLieu = badgeLieu;
  protected readonly pharmacies = charger(() => this.service.lister({ statut: 'VALIDEE', actif: true }));
  protected readonly gardes = computed(() =>
    this.pharmacies.donnees()?.filter((p) => p.gardeActive || p.typePharmacie === 'NUIT').slice(0, 4),
  );
}
