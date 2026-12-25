import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MedicineService, errorMessage } from '../core/medicine.service';
import { Medicine, MedicineRequest, MedicineStatus } from '../core/models';
import { SUGGESTIONS } from '../core/suggestions';
import { UiService } from '../core/ui.service';
import { Icon } from './icon';

/** Refuse les champs composés uniquement d'espaces (comme @NotBlank côté backend). */
const notBlank = Validators.pattern(/.*\S.*/);

@Component({
  selector: 'app-medicine-form',
  imports: [ReactiveFormsModule, Icon],
  template: `
  <div class="overlay" (click)="closed.emit()"></div>
  <aside class="drawer" role="dialog" aria-modal="true" (keydown.escape)="closed.emit()">
    <header>
      <div>
        <h2>{{ medicine() ? 'Modifier le médicament' : 'Nouveau médicament' }}</h2>
        <p class="muted">Les champs marqués * sont obligatoires.</p>
      </div>
      <button type="button" class="btn icon" aria-label="Fermer" (click)="closed.emit()"><app-icon name="close" /></button>
    </header>

    <form [formGroup]="form" (ngSubmit)="save()">
      <div class="fields">
        @for (f of fields; track f.key) {
          <label [class.wide]="f.wide">
            <span>{{ f.label }}{{ f.required ? ' *' : '' }}</span>
            <input [formControlName]="f.key" [placeholder]="f.hint" [maxlength]="f.max" [attr.list]="'liste-' + f.key">
            <datalist [id]="'liste-' + f.key">
              @for (o of suggestions[f.key]; track o) { <option [value]="o"></option> }
            </datalist>
            @if (invalid(f.key)) { <small class="err">Champ obligatoire</small> }
            @if (f.key === 'nationalId' && duplicateId()) { <small class="err">Cet identifiant existe déjà</small> }
          </label>
        }
        <label>
          <span>Statut</span>
          <select formControlName="status">
            <option value="ACTIVE">Actif</option>
            <option value="DISCONTINUED">Arrêté</option>
          </select>
        </label>
        <label class="check">
          <input type="checkbox" formControlName="prescriptionRequired">
          <span>Sur ordonnance</span>
        </label>
        <label class="wide">
          <span>Photo du médicament *</span>
          <input type="file" accept="image/*" (change)="choisirPhoto($event)">
          @if (photo(); as p) { <img [src]="p" alt="Aperçu de la photo" style="max-width:160px;max-height:160px;object-fit:contain;margin-top:8px"> }
          @if (photoManquante()) { <small class="err">La photo est obligatoire</small> }
        </label>
        <label class="wide">
          <span>Description</span>
          <textarea formControlName="description" rows="3" maxlength="1000"></textarea>
        </label>
      </div>
      <footer>
        <button type="button" class="btn" (click)="closed.emit()">Annuler</button>
        <button class="btn primary" [disabled]="saving()">
          <app-icon name="check" /> {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
      </footer>
    </form>
  </aside>`,
})
export class MedicineForm implements OnInit {
  private api = inject(MedicineService);
  private ui = inject(UiService);
  private fb = inject(FormBuilder).nonNullable;

  medicine = input<Medicine | null>(null);
  closed = output<void>();
  saved = output<Medicine>();
  saving = signal(false);
  photo = signal<string | null>(null);
  photoManquante = signal(false);

  /** Réduit la photo (600 px au plus) et la convertit en JPEG avant l'envoi. */
  async choisirPhoto(event: Event) {
    const fichier = (event.target as HTMLInputElement).files?.[0];
    if (!fichier) return;
    try {
      const image = await createImageBitmap(fichier);
      const echelle = Math.min(1, 600 / Math.max(image.width, image.height));
      const toile = document.createElement('canvas');
      toile.width = Math.round(image.width * echelle);
      toile.height = Math.round(image.height * echelle);
      const dessin = toile.getContext('2d')!;
      dessin.fillStyle = '#fff';
      dessin.fillRect(0, 0, toile.width, toile.height);
      dessin.drawImage(image, 0, 0, toile.width, toile.height);
      this.photo.set(toile.toDataURL('image/jpeg', 0.8));
      this.photoManquante.set(false);
    } catch {
      this.ui.error('Image illisible : choisissez un fichier JPG ou PNG.');
    }
  }

  fields = [
    { key: 'activeIngredient', label: 'Principe actif (DCI)', hint: 'Paracétamol', max: 150, required: true, wide: true },
    { key: 'name', label: 'Nom commercial', hint: 'Doliprane', max: 150, required: true, wide: true },
    { key: 'dosage', label: 'Dosage', hint: '500mg', max: 50, required: true, wide: false },
    { key: 'form', label: 'Forme', hint: 'comprimé', max: 50, required: true, wide: false },
    { key: 'laboratory', label: 'Laboratoire', hint: 'Sanofi', max: 100, required: false, wide: false },
    { key: 'category', label: 'Catégorie', hint: 'Antalgique', max: 100, required: false, wide: false },
    { key: 'nationalId', label: 'Identifiant national (AMM)', hint: 'AMM-10001', max: 50, required: false, wide: true },
  ];

  form = this.fb.group({
    name: ['', [Validators.required, notBlank]],
    nationalId: [''],
    activeIngredient: ['', [Validators.required, notBlank]],
    dosage: ['', [Validators.required, notBlank]],
    form: ['', [Validators.required, notBlank]],
    laboratory: [''],
    category: [''],
    prescriptionRequired: [false],
    description: [''],
    status: ['ACTIVE' as MedicineStatus],
  });

  suggestions: Record<string, string[]> = SUGGESTIONS;
  private existing: Medicine[] = [];

  constructor() {
    this.api.findAll().subscribe({ next: l => this.existing = l, error: () => {} });
  }

  duplicateId() {
    const id = this.form.controls.nationalId.value.trim().toLowerCase();
    return !!id && this.existing.some(x => x.id !== this.medicine()?.id && x.nationalId?.toLowerCase() === id);
  }

  /** Même nom, dosage et forme qu'un médicament déjà enregistré. */
  duplicateMedicine() {
    const v = this.form.getRawValue();
    const key = (m: { name: string; dosage: string; form: string }) =>
      [m.name, m.dosage, m.form].map(x => x.replace(/\s+/g, '').toLowerCase()).join('|');
    return this.existing.some(x => x.id !== this.medicine()?.id && key(x) === key(v));
  }

  ngOnInit() {
    const m = this.medicine();
    if (!m) return;
    this.photo.set(m.imageUrl ?? null);
    const values = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v ?? '']));
    this.form.patchValue(values);
  }

  invalid(key: string) {
    const control = this.form.get(key)!;
    return control.touched && control.invalid;
  }

  save() {
    if (this.duplicateId()) { this.ui.error('Identifiant AMM déjà utilisé.'); return; }
    if (this.duplicateMedicine()) { this.ui.error('Ce médicament existe déjà (même nom, dosage et forme).'); return; }
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    if (!this.photo()) { this.photoManquante.set(true); this.ui.error('Ajoutez la photo du médicament.'); return; }
    const v = this.form.getRawValue();
    const body: MedicineRequest = {
      ...v,
      // sans nouvelle photo, le serveur garde l’ancienne
      imageUrl: this.photo()!.startsWith('data:') ? this.photo() : null,
      nationalId: v.nationalId || null,
      laboratory: v.laboratory || null,
      category: v.category || null,
      description: v.description || null,
    };
    const m = this.medicine();
    this.saving.set(true);
    (m ? this.api.update(m.id, body) : this.api.create(body)).subscribe({
      next: result => {
        this.ui.success(m ? 'Médicament modifié' : 'Médicament ajouté');
        this.saved.emit(result);
      },
      error: e => { this.saving.set(false); this.ui.error(errorMessage(e)); },
    });
  }
}
