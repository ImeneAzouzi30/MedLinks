import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MedicamentService } from './services/medicament.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <!-- lumière et ombre communes à tous les dessins de médicaments -->
    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      <linearGradient id="volume" x1="0.2" y1="0" x2="0.6" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0.5" /><stop offset="0.45" stop-color="#fff" stop-opacity="0" />
        <stop offset="0.55" stop-color="#03045e" stop-opacity="0" /><stop offset="1" stop-color="#03045e" stop-opacity="0.32" />
      </linearGradient>
    </svg>
    <router-outlet />
    <datalist id="medicaments">
      @for (m of medicaments.liste; track m.id) {
        <option [value]="medicaments.libelle(m.id)"></option>
      }
    </datalist>
  `,
})
export class App {
  protected readonly medicaments = inject(MedicamentService);
}
