import { Component, computed, ElementRef, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../auth.service';
import { Icone } from '../partage/icone';
import { allerALaFaute } from '../partage/saisie';
import { charger, messageErreur } from '../services/chargement';
import { Ordonnance, OrdonnanceService } from '../services/ordonnance.service';

const TAILLE_MAX = 5 * 1024 * 1024;

/** Sans accents ni majuscules, pour la recherche. */
function simplifier(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Ordonnance à joindre à une réservation : une déjà déposée, ou un nouveau fichier. */
@Component({
  selector: 'app-choix-ordonnance',
  imports: [FormsModule, Icone],
  template: `
    <h3>Votre ordonnance</h3>
    <p>Obligatoire pour {{ noms() }}. Le pharmacien la lit avant de répondre. Apportez aussi l’original au retrait.</p>
    @if (!auth.profil()) {
      <p><strong>Connectez-vous pour la joindre.</strong></p>
    } @else {
      @if (liste().length && !formulaire()) {
        <div class="champ choix">
          <label for="ordonnance-recherche">Ordonnance déposée</label>
          <input id="ordonnance-recherche" role="combobox" autocomplete="off" aria-autocomplete="list" aria-controls="ordonnance-liste"
            placeholder="Médecin ou date" [attr.aria-expanded]="ouverte()" [attr.aria-invalid]="manque()"
            [attr.aria-activedescendant]="ouverte() && proposees()[active()] ? 'ordonnance-' + active() : null"
            [value]="recherche() ?? libelleChoisie()" (focus)="ouvrir($event)" (click)="ouverte.set(true)" (input)="chercher($event)" (keydown)="touche($event)" (blur)="fermer()" />
          <span class="fleche" aria-hidden="true"></span>
          <!-- mousedown bloqué : le champ garde le focus jusqu'au clic -->
          <ul id="ordonnance-liste" class="sans-puces" role="listbox" aria-label="Ordonnances déposées" [hidden]="!ouverte()" (mousedown)="$event.preventDefault()">
            @for (o of proposees(); track o.id; let i = $index) {
              <li role="option" [id]="'ordonnance-' + i" [class.active]="i === active()" [class.choisi]="o.id === ordonnance()" [attr.aria-selected]="o.id === ordonnance()" (click)="choisir(o)">{{ libelle(o) }}</li>
            } @empty {
              <li class="aucune" role="presentation">Aucune ordonnance trouvée</li>
            }
          </ul>
        </div>
      }
      @if (deposees.erreur()) {<p class="faute" role="alert">{{ deposees.erreur() }} <button class="lien" type="button" (click)="deposees.relancer()">Réessayer</button></p>}
      @if (formulaire()) {
        <form class="formulaire" (ngSubmit)="deposer()">
          <label class="champ entier">Nom du médecin
            <input name="medecin" maxlength="100" placeholder="Ben Ali" [(ngModel)]="medecin" [attr.aria-invalid]="tente() && !medecin().trim()" />
            @if (tente() && !medecin().trim()) {<span class="faute">Écrivez le nom du médecin.</span>}
          </label>
          <label class="champ entier">Date de l’ordonnance
            <input name="date" type="date" [max]="aujourdhui" [(ngModel)]="date" [attr.aria-invalid]="tente() && !dateValide()" />
            @if (tente() && !dateValide()) {<span class="faute">Indiquez la date écrite sur l’ordonnance.</span>}
          </label>
          <label class="champ entier">Photo ou PDF, 5 Mo au plus
            <input name="fichier" type="file" accept=".pdf,.jpg,.jpeg,.png" (change)="lireFichier($event)" [attr.aria-invalid]="tente() && !!fauteFichier()" />
            @if ((tente() || fichier()) && fauteFichier(); as f) {<span class="faute">{{ f }}</span>}
          </label>
          @if (erreur()) {<p class="erreur-champ" role="alert">{{ erreur() }}</p>}
          <div class="rangee">
            <button class="btn nuit" [disabled]="envoi()">{{ envoi() ? 'Envoi…' : 'Joindre cette ordonnance' }}</button>
            @if (liste().length) {<button class="lien" type="button" (click)="nouvelle.set(false)">Annuler</button>}
          </div>
        </form>
      } @else if (deposees.donnees()) {
        <button class="btn clair" type="button" (click)="nouvelle.set(true)"><app-icone nom="plus" />Nouvelle ordonnance</button>
      }
    }
    @if (manque()) {<p class="faute" role="alert">Joignez votre ordonnance pour pouvoir réserver.</p>}
  `,
  styles: `
    :host { display: block; margin: 0 0 20px; padding: 18px 20px; border-radius: 26px; background: var(--pate); box-shadow: var(--relief-petit); }
    h3 { margin: 0 0 4px; font-size: 20px; }
    p { margin: 0 0 12px; line-height: 1.5; }
    p:last-child { margin: 12px 0 0; }
    .choix { position: relative; margin-bottom: 14px; }
    .choix input { padding-right: 40px; text-overflow: ellipsis; }
    .fleche { position: absolute; right: 18px; bottom: 21px; width: 7px; height: 7px; border: solid var(--fonce); border-width: 0 2px 2px 0; transform: rotate(45deg); pointer-events: none; }
    .choix ul { position: absolute; z-index: 5; top: calc(100% + 6px); left: 0; right: 0; max-height: 240px; overflow-y: auto; box-sizing: border-box; padding: 6px; border: 1.5px solid var(--contour); border-radius: 18px; background: #fff; box-shadow: 0 14px 28px -8px rgb(2 62 138 / 0.35); font-size: 16px; font-weight: 400; }
    .choix li { padding: 11px 12px; border-radius: 12px; line-height: 1.3; overflow-wrap: anywhere; cursor: pointer; }
    .choix li:is(.active, :hover):not(.aucune) { background: #ddf3fa; }
    .choix .choisi { font-weight: 700; }
    .choix .aucune { color: var(--gris); cursor: default; }
    input[type='file'] { padding-block: 10px; }
  `,
})
export class ChoixOrdonnance {
  /** Identifiant de l'ordonnance choisie. */
  readonly ordonnance = model<string | undefined>(undefined);
  readonly noms = input.required<string>();
  readonly manque = input(false);

  protected readonly auth = inject(AuthService);
  private readonly service = inject(OrdonnanceService);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly aujourdhui = new Date().toLocaleDateString('en-CA');

  protected readonly deposees = charger(() => (this.auth.profil() ? this.service.mesOrdonnances(0, 200) : undefined));
  private readonly ajoutees = signal<Ordonnance[]>([]);
  protected readonly liste = computed(() => [...this.ajoutees(), ...(this.deposees.donnees()?.content ?? [])]);
  protected readonly nouvelle = signal(false);

  protected readonly ouverte = signal(false);
  /** Texte tapé ; absent tant que le client n'a rien écrit. */
  protected readonly recherche = signal<string | undefined>(undefined);
  protected readonly active = signal(0);
  protected readonly libelleChoisie = computed(() => {
    const o = this.liste().find((x) => x.id === this.ordonnance());
    return o ? this.libelle(o) : '';
  });
  protected readonly proposees = computed(() => {
    const mots = simplifier(this.recherche() ?? '').split(/\s+/);
    return this.liste().filter((o) => mots.every((m) => simplifier(this.libelle(o)).includes(m)));
  });
  protected readonly formulaire = computed(() => this.nouvelle() || (!!this.deposees.donnees() && !this.liste().length));

  protected readonly medecin = signal('');
  protected readonly date = signal('');
  protected readonly fichier = signal<File | undefined>(undefined);
  protected readonly tente = signal(false);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  protected readonly dateValide = computed(() => !!this.date() && this.date() <= this.aujourdhui);
  protected readonly fauteFichier = computed(() => {
    const f = this.fichier();
    if (!f) return 'Choisissez la photo ou le PDF de votre ordonnance.';
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) return 'Choisissez un fichier PDF, JPG ou PNG.';
    return f.size > TAILLE_MAX ? 'Ce fichier dépasse 5 Mo.' : '';
  });

  protected jour(date: string): string {
    return new Date(date + 'T00:00').toLocaleDateString('fr-FR');
  }

  protected libelle(o: Ordonnance): string {
    return `Dr ${o.doctorName}, ${this.jour(o.issueDate)}`;
  }

  protected ouvrir(e: Event): void {
    (e.target as HTMLInputElement).select();
    this.active.set(0);
    this.ouverte.set(true);
  }

  protected chercher(e: Event): void {
    this.recherche.set((e.target as HTMLInputElement).value);
    this.active.set(0);
    this.ouverte.set(true);
  }

  protected choisir(o: Ordonnance): void {
    this.ordonnance.set(o.id);
    this.fermer();
  }

  /** Le champ réaffiche l'ordonnance choisie, même si une recherche était commencée. */
  protected fermer(): void {
    this.ouverte.set(false);
    this.recherche.set(undefined);
  }

  protected touche(e: KeyboardEvent): void {
    const n = this.proposees().length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.ouverte()) this.ouverte.set(true);
      else if (n) this.active.update((i) => (i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
      setTimeout(() => document.getElementById(`ordonnance-${this.active()}`)?.scrollIntoView({ block: 'nearest' }));
    } else if (e.key === 'Enter') {
      // Entrée ne doit pas envoyer la réservation
      e.preventDefault();
      const o = this.proposees()[this.active()];
      if (this.ouverte() && o) this.choisir(o);
    } else if (e.key === 'Escape' && this.ouverte()) {
      e.preventDefault();
      this.fermer();
    }
  }

  protected lireFichier(e: Event): void {
    this.fichier.set((e.target as HTMLInputElement).files?.[0]);
  }

  protected deposer(): void {
    this.tente.set(true);
    this.erreur.set('');
    const fichier = this.fichier();
    if (!this.medecin().trim() || !this.dateValide() || !fichier || this.fauteFichier()) {
      allerALaFaute(this.hote.nativeElement);
      return;
    }
    if (this.envoi()) return;
    this.envoi.set(true);
    this.service.creer({ doctorName: this.medecin().trim(), issueDate: this.date(), items: [] }, fichier).subscribe({
      next: (o) => {
        this.envoi.set(false);
        this.ajoutees.update((l) => [o, ...l]);
        this.ordonnance.set(o.id);
        this.nouvelle.set(false);
        this.tente.set(false);
        this.medecin.set('');
        this.date.set('');
        this.fichier.set(undefined);
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
