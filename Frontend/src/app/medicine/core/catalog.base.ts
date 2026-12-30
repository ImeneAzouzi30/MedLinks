import { Router } from '@angular/router';
import { Directive, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';
import { correspond } from '../../services/medicament.service';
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
  /** Le texte est cherché dans le nom, le dosage et le principe actif. */
  rows = computed(() => this.items().filter(m =>
    correspond(`${m.name} ${m.dosage} ${m.activeIngredient}`, this.query()) &&
    (!this.status() || m.status === this.status()) &&
    (!this.category() || m.category === this.category()) &&
    (!this.lab() || m.laboratory === this.lab())));

  constructor() {
    this.requests.pipe(
      tap(() => this.error.set('')),
      switchMap(() => this.api.findAll().pipe(
        catchError(e => { this.error.set(errorMessage(e)); return of([] as Medicine[]); }),
      )),
      takeUntilDestroyed(),
    ).subscribe(data => { this.items.set(data); this.loading.set(false); });
    this.reload();
    effect(() => this.query.set(this.q() ?? ''));
    effect(() => this.category.set(this.cat() ?? ''));
  }

  reload() { this.requests.next(); }
  open(m: Medicine | null) { this.editing.set(m); this.formOpen.set(true); }

  onSaved(m: Medicine) {
    this.formOpen.set(false);
    if (this.editing()) this.reload();
    else this.router.navigate([this.base + '/medicaments', m.id]);
  }

  remove(m: Medicine) {
    this.ui.ask({
      title: `Supprimer ${m.name} ?`,
      text: 'Impossible si une pharmacie l’a encore en stock. Il quittera aussi les listes de substituts. Pour garder l’historique, choisissez plutôt le statut « Arrêté ».',
      action: () => this.api.delete(m.id).subscribe({
        next: () => { this.ui.success('Médicament supprimé'); this.reload(); },
        error: e => this.ui.error(errorMessage(e)),
      }),
    });
  }
}
