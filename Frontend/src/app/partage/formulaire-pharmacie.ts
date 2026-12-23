import { Component, computed, DestroyRef, ElementRef, inject, input, linkedSignal, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, map, of, Subject, switchMap, timer } from 'rxjs';
import { Dossier, Jour, PharmacieRequest } from '../modeles';
import { AdresseService, AdresseTrouvee, LieuTrouve, Position } from '../services/adresse.service';
import { JOURS } from '../services/formats';
import { Carte } from './carte';
import { allerALaFaute, EMAIL, TELEPHONE } from './saisie';

const VIDE = {
  nom: '', adresse: '', ville: '', telephone: '', typePharmacie: 'JOUR' as PharmacieRequest['typePharmacie'],
  heureOuverture: '08:00', heureFermeture: '20:00', jourRepos: '' as Jour | '',
  prenom: '', nomPharmacien: '', telephonePharmacien: '', email: '', numeroOrdre: '',
};
type Champ = Exclude<keyof typeof VIDE, 'typePharmacie' | 'jourRepos'> | 'proprietaire' | 'position';
/** Noms utilisés dans la liste de ce qui manque, dans l'ordre du formulaire. */
const LIBELLES: Record<Champ, string> = {
  nom: 'nom de la pharmacie', adresse: 'adresse postale', ville: 'ville', telephone: 'téléphone de la pharmacie',
  heureOuverture: 'heure d’ouverture', heureFermeture: 'heure de fermeture', prenom: 'prénom', nomPharmacien: 'nom de famille', telephonePharmacien: 'téléphone personnel', email: 'e-mail',
  numeroOrdre: 'n° d’inscription à l’Ordre', proprietaire: 'n° de compte', position: 'position sur la carte',
};

/** Saisie d'une pharmacie et de son pharmacien, avec la position sur la carte. */
@Component({
  selector: 'app-formulaire-pharmacie',
  imports: [Carte, FormsModule],
  template: `
    <form class="formulaire" (ngSubmit)="enregistrer()">
      <h2>Pharmacie</h2>
      <label class="champ entier">Nom de la pharmacie
        <input name="nom" maxlength="255" [ngModel]="valeurs().nom" (ngModelChange)="changer({ nom: $event })" (blur)="quitter('nom')" [attr.aria-invalid]="!!visibles().nom" />
        @if (visibles().nom; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ entier">Adresse postale
        <input name="adresse" maxlength="255" autocomplete="street-address" placeholder="N°, rue, code postal" [ngModel]="valeurs().adresse" (ngModelChange)="changer({ adresse: $event })" (blur)="quitter('adresse')" [attr.aria-invalid]="!!visibles().adresse" />
        @if (visibles().adresse; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Ville
        <input name="ville" maxlength="255" [ngModel]="valeurs().ville" (ngModelChange)="changer({ ville: $event })" (blur)="quitter('ville')" [attr.aria-invalid]="!!visibles().ville" />
        @if (visibles().ville; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Téléphone (facultatif)
        <input name="telephone" type="tel" maxlength="20" placeholder="71 000 000" [ngModel]="valeurs().telephone" (ngModelChange)="changer({ telephone: $event })" (blur)="quitter('telephone')" [attr.aria-invalid]="!!visibles().telephone" />
        @if (visibles().telephone; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <div class="entier placer">
        <button class="btn clair" type="button" [disabled]="recherche()" (click)="placerAdresse()">{{ recherche() ? 'Recherche…' : 'Placer cette adresse sur la carte' }}</button>
        <span class="gris" role="status">{{ resultat() }}</span>
        @if (choix().length) {
          <ul>
            @for (l of choix(); track l.libelle) {<li><button class="lien" type="button" (click)="choisirLieu(l)">{{ l.libelle }}</button></li>}
          </ul>
        }
      </div>
      <fieldset>
        <legend>Type</legend>
        <label><input type="radio" name="type" value="JOUR" [ngModel]="valeurs().typePharmacie" (ngModelChange)="changerType($event)" />Pharmacie de jour</label>
        <label><input type="radio" name="type" value="NUIT" [ngModel]="valeurs().typePharmacie" (ngModelChange)="changerType($event)" />Pharmacie de nuit</label>
      </fieldset>
      <label class="champ">Ouverture
        <input name="heureOuverture" type="time" [ngModel]="valeurs().heureOuverture" (ngModelChange)="changer({ heureOuverture: $event })" (blur)="quitter('heureOuverture')" [attr.aria-invalid]="!!visibles().heureOuverture" />
        @if (visibles().heureOuverture; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Fermeture
        <input name="heureFermeture" type="time" [ngModel]="valeurs().heureFermeture" (ngModelChange)="changer({ heureFermeture: $event })" (blur)="quitter('heureFermeture')" [attr.aria-invalid]="!!visibles().heureFermeture" />
        @if (visibles().heureFermeture; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Jour de repos
        <select name="jourRepos" [ngModel]="valeurs().jourRepos" (ngModelChange)="changer({ jourRepos: $event })">
          <option value="">Aucun</option>
          @for (j of jours; track j[0]) {<option [value]="j[0]">{{ j[1] }}</option>}
        </select>
      </label>
      <h2>Pharmacien</h2>
      <label class="champ">Prénom
        <input name="prenom" maxlength="255" autocomplete="given-name" [ngModel]="valeurs().prenom" (ngModelChange)="changer({ prenom: $event })" (blur)="quitter('prenom')" [attr.aria-invalid]="!!visibles().prenom" />
        @if (visibles().prenom; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Nom de famille
        <input name="nomPharmacien" maxlength="255" autocomplete="family-name" [ngModel]="valeurs().nomPharmacien" (ngModelChange)="changer({ nomPharmacien: $event })" (blur)="quitter('nomPharmacien')" [attr.aria-invalid]="!!visibles().nomPharmacien" />
        @if (visibles().nomPharmacien; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">Téléphone personnel
        <input name="telephonePharmacien" type="tel" maxlength="20" autocomplete="tel" placeholder="20 000 000" [ngModel]="valeurs().telephonePharmacien" (ngModelChange)="changer({ telephonePharmacien: $event })" (blur)="quitter('telephonePharmacien')" [attr.aria-invalid]="!!visibles().telephonePharmacien" />
        @if (visibles().telephonePharmacien; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">E-mail
        <input name="email" type="email" maxlength="255" autocomplete="email" placeholder="nom@exemple.tn" [ngModel]="valeurs().email" (ngModelChange)="changer({ email: $event })" (blur)="quitter('email')" [attr.aria-invalid]="!!visibles().email" />
        @if (visibles().email; as f) {<span class="faute">{{ f }}</span>}
      </label>
      <label class="champ">N° d’inscription à l’Ordre
        <input name="numeroOrdre" maxlength="255" [ngModel]="valeurs().numeroOrdre" (ngModelChange)="changer({ numeroOrdre: $event })" (blur)="quitter('numeroOrdre')" [attr.aria-invalid]="!!visibles().numeroOrdre" />
        @if (visibles().numeroOrdre; as f) {<span class="faute">{{ f }}</span>}
      </label>
      @if (!dossier()) {
        <label class="champ">N° de compte (provisoire)
          <input name="proprietaire" type="number" inputmode="numeric" min="1" step="1" [(ngModel)]="proprietaire" (blur)="quitter('proprietaire')" [attr.aria-invalid]="!!visibles().proprietaire" />
          @if (visibles().proprietaire; as f) {<span class="faute">{{ f }}</span>}
        </label>
      }
      <p class="gris entier">Ces coordonnées servent à la vérification. Les clients ne les voient pas.</p>
      @if (bilan(); as b) {<p class="bilan" role="alert">{{ b }}</p>}
      <button class="btn" [disabled]="envoi()">{{ action() || (dossier() ? 'Enregistrer' : 'Créer la pharmacie') }}</button>
      <span class="reussite" role="status">{{ message() }}</span>
      @if (erreur()) {<p class="erreur-champ entier" role="alert">{{ erreur() }}</p>}
    </form>
    <div class="cote">
      <ng-content />
      <div>
        <h2>Position sur la carte</h2>
        <app-carte [lieux]="repere()" [modifiable]="true" (deplace)="deplacer($event)" />
        @if (visibles().position; as f) {<p class="faute">{{ f }}</p>}
        <p class="gris">{{ position() ? 'Glissez le repère devant l’entrée de la pharmacie.' : 'Cliquez sur la carte : l’adresse se remplit toute seule.' }}</p>
        <div role="status">
          @if (proposition(); as a) {
            <p>Adresse de ce point : <strong>{{ a.adresse }}, {{ a.ville }}</strong></p>
            <button class="lien" type="button" (click)="utiliser(a)">Remplacer l’adresse postale</button>
          } @else if (avisPoint()) {<p>{{ avisPoint() }}</p>}
        </div>
      </div>
    </div>
  `,
  host: { class: 'colonnes' },
  styles: `
    form { flex: 3 1 420px; align-items: flex-start; padding: 26px; box-sizing: border-box; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    .cote { flex: 2 1 340px; display: flex; flex-direction: column; gap: 24px; }
    app-carte { height: 300px; }
    h2 { flex: 1 1 100%; margin: 0; font-size: 24px; }
    form h2:not(:first-child) { margin-top: 14px; }
    .cote h2 { margin-bottom: 12px; }
    p { margin: 10px 0 0; }
    form p { flex: 1 1 100%; margin: 0; }
    .placer { flex: 1 1 100%; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
    ul { flex: 1 1 100%; margin: 0; padding: 0; list-style: none; }
    li .lien { text-align: left; }
    .placer span { flex: 1 1 200px; }
    fieldset { flex: 1 1 100%; margin: 0; padding: 0; border: 0; display: flex; flex-wrap: wrap; gap: 0 24px; }
    legend { font-size: 14px; font-weight: 700; }
    fieldset label { display: flex; align-items: center; gap: 10px; min-height: 44px; }
    fieldset input { width: 20px; height: 20px; margin: 0; accent-color: var(--bleu); }
    .bilan { box-sizing: border-box; padding: 14px 18px; border-radius: 22px; background: #fde0df; box-shadow: var(--relief-petit); color: #7a1414; font-weight: 700; }
    .reussite { align-self: center; color: #0a5637; font-weight: 700; }
    @media (max-width: 600px) { form, .cote { flex-basis: 100%; } }
  `,
})
export class FormulairePharmacie {
  readonly dossier = input<Dossier>();
  /** Texte du bouton, s'il diffère de « Enregistrer » ou « Créer la pharmacie ». */
  readonly action = input('');
  readonly envoi = input(false);
  readonly erreur = input('');
  readonly message = input('');
  readonly soumis = output<PharmacieRequest>();
  protected readonly jours = Object.entries(JOURS);
  private readonly adresses = inject(AdresseService);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);

  // la saisie repart de la fiche quand on change de pharmacie, pas à chaque relecture
  private readonly id = computed(() => this.dossier()?.pharmacie.id);
  protected readonly valeurs = linkedSignal({
    source: this.id,
    computation: () => {
      const d = this.dossier();
      if (!d) return VIDE;
      const { pharmacie: p, pharmacien: f } = d;
      return {
        nom: p.nom, adresse: p.adresse, ville: p.ville, telephone: p.telephone ?? '', typePharmacie: p.typePharmacie,
        heureOuverture: p.heureOuverture.slice(0, 5), heureFermeture: p.heureFermeture.slice(0, 5), jourRepos: p.jourRepos ?? ('' as const),
        prenom: f?.prenom ?? '', nomPharmacien: f?.nom ?? '', telephonePharmacien: f?.telephone ?? '',
        email: f?.email ?? '', numeroOrdre: f?.numeroOrdre ?? '',
      };
    },
  });
  protected readonly position = linkedSignal<number | undefined, Position | undefined>({
    source: this.id,
    computation: () => {
      const p = this.dossier()?.pharmacie;
      return p && { latitude: p.latitude, longitude: p.longitude };
    },
  });
  protected readonly proprietaire = linkedSignal<number | null>(() => this.dossier()?.pharmacie.proprietaireId ?? null);

  // ---- carte et adresse ----
  // change quand la carte doit se recadrer sur le repère
  private readonly placement = signal(0);
  protected readonly repere = computed(() => {
    const p = this.position();
    return p ? [{ id: this.placement(), nom: this.valeurs().nom || 'Pharmacie', ...p }] : [];
  });
  /** Dernière adresse remplie par la carte : tant qu'elle n'est pas corrigée à la main, la carte peut la remplacer. */
  private readonly automatique = signal<AdresseTrouvee | undefined>(undefined);
  protected readonly proposition = signal<AdresseTrouvee | undefined>(undefined);
  protected readonly avisPoint = signal('');
  protected readonly recherche = signal(false);
  protected readonly resultat = signal('');
  /** Rues du même nom : le pharmacien choisit son quartier. */
  protected readonly choix = signal<LieuTrouve[]>([]);
  private readonly points = new Subject<Position>();

  constructor() {
    // le délai évite une requête par clic : le service gratuit en accepte une par seconde
    this.points
      .pipe(
        switchMap((p) => timer(600).pipe(
          switchMap(() => this.adresses.depuisPosition(p)),
          map((a) => ({ a, texte: 'Aucune adresse connue à cet endroit. Écrivez-la dans le formulaire.' })),
          catchError(() => of({ a: undefined, texte: 'Adresse introuvable pour le moment. Écrivez-la dans le formulaire.' })),
        )),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(({ a, texte }) => {
        this.avisPoint.set(a ? '' : texte);
        if (!a) return;
        const v = this.valeurs();
        const auto = this.automatique();
        const libre = !v.adresse.trim() || (v.adresse === auto?.adresse && v.ville === auto.ville);
        if (libre) this.utiliser(a);
        else if (v.adresse !== a.adresse || v.ville !== a.ville) this.proposition.set(a);
      });
  }

  protected deplacer(p: Position): void {
    this.position.set(p);
    this.proposition.set(undefined);
    this.resultat.set('');
    this.choix.set([]);
    this.avisPoint.set('Recherche de l’adresse…');
    this.points.next(p);
  }

  protected utiliser(a: AdresseTrouvee): void {
    this.changer(a);
    this.automatique.set(a);
    this.proposition.set(undefined);
    this.avisPoint.set('Adresse postale remplie depuis la carte. Vérifiez le numéro et la ville.');
  }

  protected placerAdresse(): void {
    const v = this.valeurs();
    if (!v.adresse.trim() || !v.ville.trim()) {
      this.quitter('adresse');
      this.quitter('ville');
      this.resultat.set('Écrivez d’abord l’adresse et la ville.');
      return;
    }
    this.recherche.set(true);
    this.resultat.set('');
    this.choix.set([]);
    this.adresses.chercher(v.adresse, v.ville).subscribe({
      next: (lieux) => {
        this.recherche.set(false);
        if (lieux.length === 1) {
          this.choisirLieu(lieux[0]);
          return;
        }
        this.choix.set(lieux);
        this.resultat.set(lieux.length
          ? 'Plusieurs rues portent ce nom. Choisissez la vôtre :'
          : 'Adresse introuvable. Cliquez sur la carte pour placer la pharmacie.');
      },
      error: () => {
        this.recherche.set(false);
        this.resultat.set('La recherche ne répond pas. Cliquez sur la carte pour placer la pharmacie.');
      },
    });
  }

  protected choisirLieu({ latitude, longitude, libelle }: LieuTrouve): void {
    this.position.set({ latitude, longitude });
    this.placement.update((n) => n + 1);
    this.proposition.set(undefined);
    this.avisPoint.set('');
    this.choix.set([]);
    this.resultat.set(`Repère placé : ${libelle}. Glissez-le devant l’entrée.`);
  }

  // ---- contrôle de la saisie ----
  private readonly tente = signal(false);
  private readonly quittes = signal<ReadonlySet<Champ>>(new Set());
  protected readonly fautes = computed<Partial<Record<Champ, string>>>(() => {
    const v = this.valeurs();
    const n = this.proprietaire();
    const f: Partial<Record<Champ, string>> = {};
    const requis = (champ: Exclude<Champ, 'proprietaire' | 'position'>, texte: string) => {
      if (!v[champ].trim()) f[champ] = texte;
    };
    requis('nom', 'Écrivez le nom de la pharmacie.');
    requis('adresse', 'Écrivez l’adresse ou cliquez sur la carte.');
    requis('ville', 'Écrivez la ville.');
    if (v.telephone.trim() && !TELEPHONE.test(v.telephone.trim())) f.telephone = 'Il faut 8 chiffres, par exemple 71 000 000.';
    requis('heureOuverture', 'Choisissez l’heure d’ouverture.');
    requis('heureFermeture', 'Choisissez l’heure de fermeture.');
    requis('prenom', 'Écrivez le prénom.');
    requis('nomPharmacien', 'Écrivez le nom de famille.');
    if (!TELEPHONE.test(v.telephonePharmacien.trim())) f.telephonePharmacien = 'Il faut 8 chiffres, par exemple 20 000 000.';
    if (!EMAIL.test(v.email.trim())) f.email = 'Écrivez un e-mail complet, par exemple nom@exemple.tn.';
    requis('numeroOrdre', 'Écrivez le numéro d’inscription à l’Ordre.');
    if (!Number.isInteger(n) || n! < 1) f.proprietaire = 'Écrivez un nombre entier à partir de 1.';
    if (!this.position()) f.position = 'Cliquez sur la carte pour placer la pharmacie.';
    return f;
  });
  /** Une faute s'affiche quand on quitte le champ, puis toutes à l'enregistrement. */
  protected readonly visibles = computed<Partial<Record<Champ, string>>>(() => {
    const quittes = this.quittes();
    return this.tente() ? this.fautes()
      : Object.fromEntries(Object.entries(this.fautes()).filter(([c]) => quittes.has(c as Champ)));
  });
  protected readonly bilan = computed(() => {
    const manquants = (Object.keys(LIBELLES) as Champ[]).filter((c) => this.fautes()[c]);
    return this.tente() && manquants.length ? `À compléter ou à corriger : ${manquants.map((c) => LIBELLES[c]).join(', ')}.` : '';
  });

  protected quitter(c: Champ): void {
    this.quittes.update((q) => new Set(q).add(c));
  }

  /** Les horaires habituels suivent le type ; des horaires personnels sont conservés. */
  protected changerType(typePharmacie: PharmacieRequest['typePharmacie']): void {
    const v = this.valeurs();
    const [debut, fin] = typePharmacie === 'NUIT' ? ['20:00', '08:00'] : ['08:00', '20:00'];
    const habituels = v.heureOuverture === fin && v.heureFermeture === debut;
    this.changer({ typePharmacie, ...(habituels && { heureOuverture: debut, heureFermeture: fin }) });
  }

  protected changer(v: Partial<typeof VIDE>): void {
    this.valeurs.update((a) => ({ ...a, ...v }));
  }

  protected enregistrer(): void {
    if (this.envoi()) return;
    this.tente.set(true);
    if (Object.keys(this.fautes()).length) {
      allerALaFaute(this.hote.nativeElement);
      return;
    }
    this.tente.set(false);
    const v = this.valeurs();
    this.soumis.emit({
      nom: v.nom.trim(), adresse: v.adresse.trim(), ville: v.ville.trim(), telephone: v.telephone.trim(),
      typePharmacie: v.typePharmacie, heureOuverture: v.heureOuverture, heureFermeture: v.heureFermeture, jourRepos: v.jourRepos || null, ...this.position()!, proprietaireId: this.proprietaire()!,
      pharmacien: {
        nom: v.nomPharmacien.trim(), prenom: v.prenom.trim(), email: v.email.trim(),
        telephone: v.telephonePharmacien.trim(), numeroOrdre: v.numeroOrdre.trim(),
      },
    });
  }
}
