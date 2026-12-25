import { Router } from '@angular/router';
import { Directive, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, of, switchMap, tap } from 'rxjs';
import { MedicineService, errorMessage } from './medicine.service';
import { Medicine } from './models';
import { UiService } from './ui.service';

@Directive()
export abstract class CatalogBase {
  protected abstract base: string;
  protected api = inject(MedicineService);
  protected ui = inject(UiService);
  protected router = inject(Router);
  private requests = new Subject<void>();

  items = signal<Medicine[]>([]);
  query = signal('');
  by = signal<'name' | 'activeIngredient'>('name');
  status = signal('');
  loading = signal(true);
  error = signal('');
  formOpen = signal(false);
  editing = signal<Medicine | null>(null);
  /** Paramètres d'URL (barre de recherche du haut et catégories de l'accueil). */
  q = input<string>();
  cat = input<string>();
  category = signal('');
  lab = signal('');
  statuses = [{ value: '', label: 'Tous' }, { value: 'ACTIVE', label: 'Actifs' }, { value: 'DISCONTINUED', label: 'Arrêtés' }];
  categories = computed(() => [...new Set(this.items().flatMap(m => m.category ? [m.category] : []))].sort());
  labs = computed(() => [...new Set(this.items().flatMap(m => m.laboratory ? [m.laboratory] : []))].sort());
  rows = computed(() => this.items().filter(m =>
    (!this.status() || m.status === this.status()) &&
    (!this.category() || m.category === this.category()) &&
    (!this.lab() || m.laboratory === this.lab())));

  constructor() {
    this.requests.pipe(
      debounceTime(250),
      tap(() => this.error.set('')),
      switchMap(() => {
        const q = this.query().trim();
        return (q ? this.api.search(this.by(), q) : this.api.findAll()).pipe(
          catchError(e => { this.error.set(errorMessage(e)); return of([] as Medicine[]); }),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe(data => { this.items.set(data); this.loading.set(false); });
    effect(() => {
      const q = this.q() ?? '';
      untracked(() => { this.by.set('name'); this.setQuery(q); });
    });
    effect(() => this.category.set(this.cat() ?? ''));
  }

  reload() { this.requests.next(); }
  setQuery(value: string) { this.query.set(value); this.reload(); }
  setBy(value: 'name' | 'activeIngredient') { this.by.set(value); this.reload(); }
  open(m: Medicine | null) { this.editing.set(m); this.formOpen.set(true); }

  onSaved(m: Medicine) {
    this.formOpen.set(false);
    if (this.editing()) this.reload();
    else this.router.navigate([this.base + '/medicaments', m.id]);
  }

  remove(m: Medicine) {
    this.ui.ask({
      title: `Supprimer ${m.name} ?`,
      text: 'Il quittera aussi le stock des pharmacies et les listes de substituts. Pour garder l’historique, choisissez plutôt le statut « Arrêté ».',
      action: () => this.api.delete(m.id).subscribe({
        next: () => { this.ui.success('Médicament supprimé'); this.reload(); },
        error: e => this.ui.error(errorMessage(e)),
      }),
    });
  }
}
