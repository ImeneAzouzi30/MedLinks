import { Router } from '@angular/router';
import { Directive, computed, effect, inject, input, numberAttribute, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MedicineService, errorMessage } from './medicine.service';
import { Alternative, Medicine } from './models';
import { UiService } from './ui.service';

@Directive()
export abstract class DetailBase {
  protected abstract base: string;
  protected api = inject(MedicineService);
  protected ui = inject(UiService);
  protected router = inject(Router);

  id = input.required({ transform: numberAttribute });
  medicine = signal<Medicine | null>(null);
  alternatives = signal<Alternative[]>([]);
  all = signal<Medicine[]>([]);
  editing = signal(false);
  error = signal('');

  candidates = computed(() => {
    const used = new Set(this.alternatives().map(a => a.alternativeId));
    return this.all().filter(m => m.id !== this.id() && !used.has(m.id));
  });

  constructor() {
    effect(onCleanup => {
      const id = this.id();
      this.medicine.set(null);
      this.editing.set(false);
      this.error.set('');
      const sub = forkJoin([this.api.findById(id), this.api.alternatives(id), this.api.findAll()]).subscribe({
        next: ([m, alts, all]) => { this.medicine.set(m); this.alternatives.set(alts); this.all.set(all); },
        error: e => this.error.set(errorMessage(e)),
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  addAlternative(value: string, reason: string) {
    if (!value) {
      this.ui.error('Choisissez d’abord un médicament dans la liste.');
      return;
    }
    this.api.addAlternative(this.id(), Number(value), reason.trim() || null).subscribe({
      next: a => { this.alternatives.update(list => [...list, a]); this.ui.success('Substitut ajouté'); },
      error: e => this.ui.error(errorMessage(e)),
    });
  }

  removeAlternative(a: Alternative) {
    this.ui.ask({
      title: `Retirer ${a.alternativeName} ?`,
      text: 'Le médicament reste dans le référentiel, seul le lien est supprimé.',
      action: () => this.api.removeAlternative(this.id(), a.alternativeId).subscribe({
        next: () => {
          this.alternatives.update(list => list.filter(x => x.id !== a.id));
          this.ui.success('Substitut retiré');
        },
        error: e => this.ui.error(errorMessage(e)),
      }),
    });
  }

  remove(m: Medicine) {
    this.ui.ask({
      title: `Supprimer ${m.name} ?`,
      text: 'Impossible si une pharmacie l’a encore en stock. Il quittera aussi les listes de substituts. Pour garder l’historique, choisissez plutôt le statut « Arrêté ».',
      action: () => this.api.delete(m.id).subscribe({
        next: () => { this.ui.success('Médicament supprimé'); this.router.navigate([this.base + '/medicaments']); },
        error: e => this.ui.error(errorMessage(e)),
      }),
    });
  }
}
