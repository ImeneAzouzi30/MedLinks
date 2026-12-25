import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { MedicineService } from '../medicine/core/medicine.service';
import { Dessin } from '../partage/dessin';
import { charger } from '../services/chargement';
import { MedicamentService } from '../services/medicament.service';
import { PharmacieService } from '../services/pharmacie.service';

/** Équivalents d'un médicament en rupture : seulement ceux qu'une pharmacie a en stock. */
@Component({
  selector: 'app-substituts',
  imports: [Dessin, RouterLink],
  template: `
    @if (disponibles(); as liste) {
      @if (liste.length) {
        <h2>Équivalents en stock</h2>
        <p>Demandez l’avis de votre pharmacien ou de votre médecin avant de changer de médicament.</p>
        <ul class="sans-puces">
          @for (s of liste; track s.id) {
            <li>
              <a routerLink="/recherche" [queryParams]="{ q: medicaments.libelle(s.id), ville: ville() || null }">
                <app-dessin [forme]="medicaments.get(s.id).dessin" [image]="medicaments.get(s.id).image" />
                <span><strong>{{ medicaments.libelle(s.id) }}</strong>{{ s.raison }}<b>{{ s.pharmacies }} pharmacie{{ s.pharmacies > 1 ? 's l’ont' : ' l’a' }} en stock</b></span>
              </a>
            </li>
          }
        </ul>
      }
    }
  `,
  styles: `
    h2 { margin: 0; font-size: 24px; }
    p { margin: 10px 0 16px; max-width: 620px; font-size: 18px; line-height: 1.55; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 360px), 1fr)); gap: 18px; }
    a { display: flex; align-items: center; gap: 18px; height: 100%; box-sizing: border-box; padding: 16px 20px; border-radius: 30px; background: var(--pate); box-shadow: var(--relief); color: var(--texte); text-decoration: none; }
    span { min-width: 0; line-height: 1.45; }
    strong, b { display: block; color: var(--nuit); }
    strong { font: 700 20px var(--titres); }
  `,
})
export class Substituts {
  readonly medicamentId = input.required<number>();
  readonly ville = input<string>();

  private readonly api = inject(MedicineService);
  private readonly pharmacies = inject(PharmacieService);
  protected readonly medicaments = inject(MedicamentService);

  private readonly lecture = charger(() => {
    const ville = this.ville();
    return this.api.alternatives(this.medicamentId()).pipe(
      switchMap((l) => l.length
        ? forkJoin(l.map((a) => this.pharmacies.disponibilites(a.alternativeId, ville).pipe(
            map((p) => ({ id: a.alternativeId, raison: a.reason, pharmacies: p.length })))))
        : of([])),
    );
  });
  protected readonly disponibles = computed(() =>
    this.lecture.donnees()?.filter((s) => s.pharmacies && this.medicaments.liste.some((m) => m.id === s.id)));
}
