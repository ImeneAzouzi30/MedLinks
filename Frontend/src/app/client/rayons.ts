import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Medicament } from '../modeles';
import { Attente } from '../partage/attente';
import { Dessin } from '../partage/dessin';
import { DessinCategorie } from '../partage/dessin-categorie';
import { Eclat } from '../partage/eclat';
import { MedicamentService } from '../services/medicament.service';

/** Accueil : les médicaments par catégorie, puis quelques-uns vendus sans ordonnance. */
@Component({
  selector: 'app-rayons',
  imports: [Attente, Dessin, DessinCategorie, Eclat, RouterLink],
  template: `
    <div class="cadre">
      <header>
        <div>
          <h2>De quoi avez-vous besoin&nbsp;?</h2>
          <p>Choisissez une catégorie pour voir ses médicaments.</p>
        </div>
        @if (service.liste.length; as n) {
          <a class="btn nuit" routerLink="/medicaments">{{ n > 1 ? 'Voir les ' + n + ' médicaments' : 'Voir le catalogue' }}</a>
        }
      </header>

      @if (service.liste.length) {
        <ul class="sans-puces categories">
          @for (c of categories(); track c.nom) {
            <li>
              <a appEclat routerLink="/medicaments" [queryParams]="{ cat: c.nom }">
                <span class="medaillon"><app-dessin-categorie [categorie]="c.nom" /></span>
                <span class="texte"><strong>{{ c.nom }}</strong><span>{{ c.nombre }} médicament{{ c.nombre > 1 ? 's' : '' }}</span></span>
              </a>
            </li>
          }
        </ul>

        @if (libres().length) {
          <h3>Sans ordonnance</h3>
          <ul class="sans-puces produits">
            @for (m of libres(); track m.id) {
              <li>
                <a appEclat [routerLink]="['/medicaments', m.id]">
                  <span class="photo">
                    @if (m.image) { <img [src]="m.image" alt="" loading="lazy" /> } @else { <app-dessin [forme]="m.dessin" /> }
                  </span>
                  <span class="texte"><strong>{{ m.nom }}</strong><span>{{ m.forme }}, {{ m.dosage }}</span></span>
                </a>
              </li>
            }
          </ul>
        }
      } @else if (!service.pret()) {
        <app-attente titre="Chargement des médicaments" />
      } @else {
        <p class="vide" role="status">
          {{ service.erreur() ? 'Le catalogue ne répond pas. Réessayez dans quelques minutes.' : 'Aucun médicament enregistré pour le moment.' }}
        </p>
      }
    </div>
  `,
  styles: `
    :host { display: block; background: #d3ecf7; }
    .cadre { padding-block: 76px; }
    header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 20px 32px; margin-bottom: 32px; }
    h2 { margin: 0; font-size: 40px; line-height: 1.1; }
    header p { margin: 10px 0 0; font-size: 18px; color: var(--gris); }
    h3 { margin: 52px 0 18px; font-size: 26px; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 20px; }

    a:not(.btn) { position: relative; isolation: isolate; display: flex; height: 100%; box-sizing: border-box; overflow: hidden; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); color: var(--gris); text-decoration: none; -webkit-tap-highlight-color: transparent; transition: transform 0.35s var(--rebond), box-shadow 0.25s ease, color 0.2s ease; }
    .texte { min-width: 0; overflow-wrap: anywhere; }
    strong { display: block; font: 700 22px/1.2 var(--titres); color: var(--nuit); transition: color 0.2s ease; }

    .categories a { flex-direction: column; gap: 18px; padding: 24px; }
    .medaillon { position: relative; display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; background: var(--pale); box-shadow: var(--creux); transition: transform 0.4s var(--rebond), background 0.2s ease; }
    /* la couleur part du médaillon et remplit la carte */
    .categories a::before { content: ''; position: absolute; top: 24px; left: 24px; z-index: -1; width: 84px; height: 84px; border-radius: 50%; background: radial-gradient(circle, var(--bleu), var(--fonce)); transform: scale(0); transition: transform 0.5s var(--souple); }
    app-dessin-categorie { width: 50px; height: 50px; }
    .categories a.choisi { color: #fff; }
    .categories a.choisi .medaillon { background: #fff; }
    .categories a.choisi::before { transform: scale(9); }
    .categories a.choisi strong { color: #fff; }

    .produits a { flex-direction: column; }
    .photo { display: grid; grid-template: 100% / 100%; place-items: center; box-sizing: border-box; padding: 12px; height: 170px; overflow: hidden; background: #fff; }
    .photo img { width: 100%; height: 100%; object-fit: contain; transition: transform 0.5s var(--souple); }
    .produits .texte { padding: 16px 22px 22px; }

    @media (hover: hover) {
      a:not(.btn):hover { transform: translateY(-8px); box-shadow: 0 26px 40px -14px rgb(2 62 138 / 0.42), inset 5px 5px 10px rgb(255 255 255 / 0.5); }
      .categories a:hover { color: #fff; }
      .categories a:hover .medaillon { background: #fff; transform: rotate(-8deg) scale(1.08); }
      .categories a:hover::before { transform: scale(9); }
      .categories a:hover strong { color: #fff; }
      .produits a:hover img { transform: scale(1.12) rotate(-2deg); }
    }
    a:not(.btn):is(:active, .choisi) { transform: scale(0.95); transition-duration: 0.12s; }

    ::ng-deep .onde { position: absolute; z-index: 2; width: var(--taille); height: var(--taille); margin: calc(var(--taille) / -2) 0 0 calc(var(--taille) / -2); border-radius: 50%; background: radial-gradient(circle, rgb(0 180 216 / 0.55), rgb(144 224 239 / 0.35) 60%, transparent 70%); pointer-events: none; animation: onde 0.6s var(--souple) both; }
    @keyframes onde { from { transform: scale(0); opacity: 1; } to { transform: scale(1); opacity: 0; } }

    /* les cartes montent quand on arrive dessus en faisant défiler la page */
    @supports (animation-timeline: view()) {
      li { animation: arrive linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; }
      @keyframes arrive { from { opacity: 0; transform: translateY(46px) scale(0.94); } }
    }

    @media (max-width: 600px) {
      .cadre { padding: 52px 16px; }
      h2 { font-size: 32px; }
      ul { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      a:not(.btn) { border-radius: 26px; }
      .categories a { gap: 14px; padding: 16px; }
      .medaillon, .categories a::before { width: 64px; height: 64px; }
      .categories a::before { top: 16px; left: 16px; }
      app-dessin-categorie { width: 38px; height: 38px; }
      strong { font-size: 18px; }
      .photo { height: 120px; }
      .produits .texte { padding: 12px 16px 16px; }
    }
  `,
})
export class Rayons {
  protected readonly service = inject(MedicamentService);

  /** Les huit catégories les plus fournies. */
  protected readonly categories = computed(() => {
    const nombres = new Map<string, number>();
    for (const { categorie: c } of this.service.liste) if (c) nombres.set(c, (nombres.get(c) ?? 0) + 1);
    return [...nombres].map(([nom, nombre]) => ({ nom, nombre })).sort((a, b) => b.nombre - a.nombre || a.nom.localeCompare(b.nom)).slice(0, 8);
  });

  /** Quatre exemples, de catégories différentes. */
  protected readonly libres = computed(() => {
    const parCategorie = new Map<string, Medicament>();
    for (const m of this.service.liste) {
      const cle = m.categorie ?? '';
      if (!m.surOrdonnance && !parCategorie.has(cle)) parCategorie.set(cle, m);
    }
    return [...parCategorie.values()].slice(0, 4);
  });
}
