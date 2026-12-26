import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UiService } from './core/ui.service';

@Component({
  selector: 'app-med-zone',
  imports: [RouterOutlet],
  template: `
  <div class="med-zone"><router-outlet />

  @if (ui.confirm(); as c) {
    <div class="overlay" (click)="ui.confirm.set(null)"></div>
    <div class="modal" role="alertdialog" aria-modal="true">
      <h2>{{ c.title }}</h2>
      <p class="muted">{{ c.text }}</p>
      <div class="end">
        <button class="btn" (click)="ui.confirm.set(null)">Garder</button>
        <button class="btn solid" (click)="c.action(); ui.confirm.set(null)">Confirmer</button>
      </div>
    </div>
  }

  <div class="toasts" aria-live="polite">
    @for (t of ui.toasts(); track t.id) { <div class="toast" [class]="t.type">{{ t.text }}</div> }
  </div></div>`,
})
export class MedZone {
  ui = inject(UiService);
}
