import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Icone } from '../partage/icone';
import {
  OrdonnanceService, Ordonnance, StatutOrdonnance, OrdonnanceItem
} from '../services/ordonnance.service';
import { AuthService } from '../auth.service';
import { MedicamentService } from '../services/medicament.service';
import { PharmacieService } from '../services/pharmacie.service';
import { Lieu } from '../modeles';

@Component({
  selector: 'app-ordonnances',
  imports: [Icone, RouterLink, DatePipe, FormsModule],
  template: `
    <div class="cadre page">

      <!-- ── ENTÊTE ── -->
      <div class="entete">
        <div>
          <h1><app-icone nom="document" /> Mes ordonnances</h1>
          <p class="sous-titre">Suivez la validation de vos ordonnances médicament par médicament.</p>
        </div>
      </div>

      <!-- ── STATS ── -->
      <div class="stats">
        <div class="stat attente"><span class="nb">{{ nbParStatut('PENDING') }}</span><span>En attente</span></div>
        <div class="stat validee"><span class="nb">{{ nbParStatut('VALIDATED') }}</span><span>Validées</span></div>
        <div class="stat rejetee"><span class="nb">{{ nbParStatut('REJECTED') }}</span><span>Refusées</span></div>
      </div>

      <!-- ── NON CONNECTÉ ── -->
      @if (!auth.estConnecte()) {
        <div class="bloc-vide">
          <app-icone nom="document" />
          <h2>Connectez-vous pour voir vos ordonnances</h2>
          <p>Pour déposer une ordonnance, cherchez votre médicament et choisissez une pharmacie.</p>
          <a class="btn" routerLink="/connexion">Se connecter</a>
        </div>

      } @else {

        <!-- ════════════ FORMULAIRE (uniquement si arrivé depuis fiche-pharmacie) ════════════ -->
        @if (formulaireOuvert()) {
          <form class="formulaire" (ngSubmit)="soumettre()">

            <div class="form-titre">
              <h2>Déposer une ordonnance</h2>
              <button type="button" class="btn-fermer" (click)="fermerFormulaire()" title="Annuler">✕</button>
            </div>

            <!-- RÉSUMÉ médicament + pharmacie (pré-remplis, non modifiables) -->
            <div class="resume-card">
              <div class="resume-ligne">
                <app-icone nom="boite" />
                <div>
                  <span class="label">Médicament</span>
                  <strong>{{ nomMed(prefilledMedicineId()!) }}</strong>
                </div>
              </div>
              <div class="resume-ligne">
                <app-icone nom="lieu" />
                <div>
                  <span class="label">Pharmacie</span>
                  <strong>{{ nomPharmacie(prefilledPharmacyId()!) }}</strong>
                </div>
              </div>
            </div>

            <!-- Champs à remplir par le patient -->
            <div class="grp">
              <label>Nom du médecin *</label>
              <input name="doctorName" type="text" required placeholder="Ben Ali"
                     [(ngModel)]="form.doctorName" />
            </div>

            <div class="grp">
              <label>Date de l'ordonnance *</label>
              <input name="issueDate" type="date" required [max]="aujourd_hui"
                     [(ngModel)]="form.issueDate" />
            </div>

            <div class="grp">
              <label>Document (PDF / image) *</label>
              <label class="file-label" for="fichier">
                <app-icone nom="document" />
                {{ fichierChoisi() ? fichierChoisi()!.name : 'Choisir un fichier…' }}
              </label>
              <input id="fichier" type="file" accept=".pdf,.jpg,.jpeg,.png"
                     class="file-hidden" (change)="onFichier($event)" />
            </div>

            <div class="grp">
              <label>Quantité *</label>
              <input name="qty" type="number" min="1" max="10" [(ngModel)]="prefilledQty" />
            </div>

            <div class="grp">
              <label>Durée du traitement (jours) *</label>
              <input name="dur" type="number" min="1" max="365" [(ngModel)]="prefilledDuration" />
            </div>

            @if (erreurFormulaire()) {
              <p class="msg-erreur">{{ erreurFormulaire() }}</p>
            }

            <div class="form-actions">
              <button type="button" class="btn clair" (click)="fermerFormulaire()">Annuler</button>
              <button type="submit" class="btn" [disabled]="envoi()">
                {{ envoi() ? 'Envoi…' : 'Déposer' }}
              </button>
            </div>
          </form>
        }

        <!-- ── INDICE : comment déposer une ordonnance ── -->
        @if (!formulaireOuvert() && ordonnances().length === 0 && !chargement()) {
          <div class="conseil-card">
            <app-icone nom="loupe" />
            <div>
              <strong>Comment déposer une ordonnance ?</strong>
              <p>Cherchez votre médicament → choisissez une pharmacie → cliquez sur "Déposer une ordonnance".</p>
              <a class="btn clair" routerLink="/medicaments">Chercher un médicament</a>
            </div>
          </div>
        }

        <!-- ════════════ LISTE DES ORDONNANCES ════════════ -->
        @if (chargement()) {
          <p class="attente-txt" role="status">Chargement…</p>
        } @else if (erreur()) {
          <div class="bloc-erreur">
            <p>{{ erreur() }}</p>
            <button class="btn danger" type="button" (click)="charger()">Réessayer</button>
          </div>
        } @else if (ordonnances().length > 0) {
          <ul class="liste sans-puces">
            @for (o of ordonnances(); track o.id) {
              <li class="carte-ordo">

                <!-- EN-TÊTE -->
                <div class="ordo-head">
                  <div>
                    <strong class="dr">Dr {{ o.doctorName }}</strong>
                    <span class="gris">
                      Émise le {{ o.issueDate | date:'dd/MM/yyyy' }}
                      · Déposée le {{ o.createdAt | date:'dd/MM/yyyy' }}
                    </span>
                  </div>
                  <div class="head-right">
                    <span class="badge badge-{{ o.validationStatus.toLowerCase() }}">
                      {{ libelle(o.validationStatus) }}
                    </span>
                    @if (o.validationStatus === 'PENDING') {
                      <button class="btn-sup" type="button" (click)="supprimer(o.id)"
                              title="Supprimer l'ordonnance">✕</button>
                    }
                  </div>
                </div>

                <!-- MÉDICAMENTS — un statut par ligne -->
                <ul class="items-liste sans-puces">
                  @for (item of o.items; track item.medicineId) {
                    <li class="item-row">
                      <div class="item-info">
                        <span class="med-nom">{{ nomMed(item.medicineId) }}</span>
                        <span class="gris">
                          {{ item.prescribedQuantity }} boîte(s) · {{ item.durationInDays }} jours
                          @if (item.pharmacyId) { · <span class="pharma-tag">{{ nomPharmacie(item.pharmacyId) }}</span> }
                        </span>
                      </div>
                      <div class="item-actions">
                        <span class="badge badge-{{ (item.itemStatus ?? 'PENDING').toLowerCase() }}">
                          {{ libelle(item.itemStatus ?? 'PENDING') }}
                        </span>

                        <!-- Retirer : médicament validé -->
                        @if (item.itemStatus === 'VALIDATED') {
                          <span class="btn-action vert">✓ À retirer</span>
                        }

                        <!-- Changer pharmacie : refusé ou en attente -->
                        @if (item.itemStatus === 'REJECTED' || (!item.itemStatus || item.itemStatus === 'PENDING')) {
                          <button class="btn-action orange" type="button"
                                  (click)="ouvrirChangePharmacie(o.id, item.medicineId)">
                            ↺ Autre pharmacie
                          </button>
                        }
                      </div>
                    </li>
                  }
                </ul>

                <!-- MESSAGE GLOBAL VALIDÉ -->
                @if (o.validationStatus === 'VALIDATED') {
                  <div class="ordo-footer">
                    <p class="validee-msg">✓ Ordonnance complète — présentez-vous avec votre document.</p>
                  </div>
                }

              </li>
            }
          </ul>
        }

        <!-- ════════════ MODAL CHANGER PHARMACIE ════════════ -->
        @if (changePharmacie()) {
          <div class="modal-overlay" (click)="fermerChangePharmacie()">
            <div class="modal" (click)="$event.stopPropagation()">
              <h3>Changer de pharmacie</h3>
              <p class="gris">{{ nomMed(changePharmacie()!.medicineId) }}</p>

              @if (disponibilites().length === 0) {
                <p class="gris">Recherche des pharmacies disponibles…</p>
              } @else {
                <ul class="sans-puces dispo-liste">
                  @for (ph of disponibilites(); track ph.id) {
                    <li class="dispo-item" [class.selected]="nouvellePharmacieId() === ph.id"
                        (click)="nouvellePharmacieId.set(ph.id)">
                      <strong>{{ ph.nom }}</strong>
                      <span class="gris">{{ ph.adresse }}, {{ ph.ville }}</span>
                    </li>
                  }
                </ul>
              }

              @if (erreurChangement()) { <p class="msg-erreur">{{ erreurChangement() }}</p> }

              <div class="form-actions">
                <button class="btn clair" type="button" (click)="fermerChangePharmacie()">Annuler</button>
                <button class="btn" type="button"
                        [disabled]="!nouvellePharmacieId() || envoiChangement()"
                        (click)="confirmerChangement()">
                  {{ envoiChangement() ? 'En cours…' : 'Confirmer' }}
                </button>
              </div>
            </div>
          </div>
        }

      }
    </div>
  `,
  styles: `
    .page { padding-block: 48px; }
    .entete { margin-bottom: 32px; }
    h1 { margin: 0; font-size: 32px; display: flex; align-items: center; gap: 10px; }
    .sous-titre { margin: 8px 0 0; color: var(--gris); font-size: 16px; }

    /* Stats */
    .stats { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 36px; }
    .stat { flex: 1 1 120px; padding: 20px 24px; border-radius: 24px; background: var(--pate); box-shadow: var(--relief); display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .nb { font: 700 32px var(--titres); }
    .attente .nb { color: #d97706; }
    .validee .nb { color: #059669; }
    .rejetee .nb { color: #dc2626; }

    /* Conseil */
    .conseil-card { display: flex; align-items: flex-start; gap: 18px; padding: 22px 24px; border-radius: 24px; background: #f0f8ff; border: 1.5px solid #cce7f8; margin-bottom: 28px; }
    .conseil-card strong { display: block; margin-bottom: 4px; font-size: 16px; }
    .conseil-card p { margin: 0 0 12px; color: var(--gris); font-size: 14px; }

    /* Formulaire */
    .formulaire { display: block; padding: 28px; border-radius: 28px; background: var(--pate); box-shadow: var(--relief); margin-bottom: 32px; }
    .form-titre { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .form-titre h2 { margin: 0; font-size: 20px; }
    .btn-fermer { padding: 4px 10px; border-radius: 8px; border: none; background: #fee2e2; color: #991b1b; font-weight: 700; cursor: pointer; font-size: 14px; }
    .resume-card { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px; border-radius: 18px; background: #e8f4fd; border: 1.5px solid #cce7f8; margin-bottom: 20px; }
    .resume-ligne { display: flex; align-items: center; gap: 12px; }
    .resume-ligne .label { display: block; font-size: 11px; color: var(--gris); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    .resume-ligne strong { display: block; font-size: 16px; }
    .grp { display: flex; flex-direction: column; gap: 5px; margin-bottom: 14px; }
    .grp label { font-weight: 700; font-size: 13px; color: var(--nuit); }
    .grp input { padding: 10px 14px; border: 1.5px solid var(--contour); border-radius: 10px; font: inherit; font-size: 14px; outline: none; background: #fff; }
    .grp input:focus { border-color: var(--bleu); box-shadow: 0 0 0 3px rgb(0 105 163 / 0.15); }
    .file-label { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border: 1.5px dashed var(--bleu); border-radius: 10px; background: #f0f8ff; cursor: pointer; font-size: 14px; color: var(--bleu); font-weight: 600; }
    .file-hidden { display: none; }
    .msg-erreur { color: #dc2626; font-size: 13px; padding: 8px 12px; background: #fff1f0; border-radius: 8px; margin: 6px 0; }
    .form-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 18px; flex-wrap: wrap; }

    /* Vide / erreur */
    .bloc-vide { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 56px 32px; border-radius: 32px; background: var(--pate); box-shadow: var(--relief); text-align: center; }
    .bloc-vide app-icone { opacity: 0.2; transform: scale(2.5); margin-bottom: 16px; }
    .bloc-vide h2 { margin: 0; font-size: 22px; }
    .bloc-erreur { padding: 20px; border-radius: 20px; background: #fff1f0; border: 1.5px solid #fca5a5; margin-bottom: 20px; }
    .attente-txt { text-align: center; padding: 48px; color: var(--gris); }

    /* Liste */
    .liste { display: flex; flex-direction: column; gap: 18px; }
    .carte-ordo { border-radius: 28px; background: var(--pate); box-shadow: var(--relief); overflow: hidden; }
    .ordo-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 18px 22px; border-bottom: 1.5px solid #e8f4fb; }
    .dr { display: block; font-size: 17px; font-weight: 700; margin-bottom: 2px; }
    .head-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .items-liste { padding: 0; margin: 0; }
    .item-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 22px; border-bottom: 1px solid #f0f8ff; flex-wrap: wrap; }
    .item-info { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
    .med-nom { font-weight: 700; font-size: 15px; }
    .pharma-tag { font-weight: 600; color: var(--bleu); }
    .item-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .btn-action { padding: 5px 12px; border-radius: 99px; border: none; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
    .btn-action.vert { background: #d1fae5; color: #065f46; cursor: default; }
    .btn-action.orange { background: #fef3c7; color: #92400e; }
    .ordo-footer { padding: 14px 22px; background: #f0fdf4; }
    .validee-msg { margin: 0; font-size: 14px; color: #059669; font-weight: 600; }
    .btn-sup { padding: 5px 9px; border-radius: 7px; border: none; background: #fee2e2; color: #991b1b; font-weight: 700; cursor: pointer; }

    /* Badges */
    .badge { padding: 3px 10px; border-radius: 99px; font-size: 12px; font-weight: 700; }
    .badge-pending   { background: #fef3c7; color: #92400e; }
    .badge-validated { background: #d1fae5; color: #065f46; }
    .badge-rejected  { background: #fee2e2; color: #991b1b; }

    /* Modal */
    .modal-overlay { position: fixed; inset: 0; background: rgb(0 0 0 / 0.4); z-index: 50; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .modal { background: #fff; border-radius: 24px; padding: 28px; max-width: 480px; width: 100%; box-shadow: 0 20px 60px rgb(0 0 0 / 0.2); }
    .modal h3 { margin: 0 0 6px; font-size: 20px; }
    .dispo-liste { display: flex; flex-direction: column; gap: 8px; margin: 14px 0; max-height: 260px; overflow-y: auto; }
    .dispo-item { padding: 12px 16px; border-radius: 14px; border: 2px solid var(--contour); cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
    .dispo-item:hover { border-color: var(--bleu); background: #f0f8ff; }
    .dispo-item.selected { border-color: var(--bleu); background: #e8f4fd; }
  `,
})
export class Ordonnances implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly service = inject(OrdonnanceService);
  private readonly medService = inject(MedicamentService);
  private readonly pharmacieService = inject(PharmacieService);
  private readonly route = inject(ActivatedRoute);

  protected readonly ordonnances = signal<Ordonnance[]>([]);
  protected readonly chargement = signal(false);
  protected readonly erreur = signal('');
  protected readonly formulaireOuvert = signal(false);
  protected readonly envoi = signal(false);
  protected readonly erreurFormulaire = signal('');
  protected readonly fichierChoisi = signal<File | null>(null);
  protected readonly aujourd_hui = new Date().toISOString().split('T')[0];

  // Pre-filled values from query params (set by fiche-pharmacie)
  protected readonly prefilledMedicineId = signal<number | null>(null);
  protected readonly prefilledPharmacyId = signal<number | null>(null);
  protected prefilledQty = 1;
  protected prefilledDuration = 7;

  // Change pharmacy modal
  protected readonly changePharmacie = signal<{ prescriptionId: string; medicineId: number } | null>(null);
  protected readonly disponibilites = signal<Lieu[]>([]);
  protected readonly nouvellePharmacieId = signal<number | null>(null);
  protected readonly envoiChangement = signal(false);
  protected readonly erreurChangement = signal('');

  protected form = { doctorName: '', issueDate: '' };

  private pharmacyNames = new Map<number, string>();

  ngOnInit() {
    if (this.auth.estConnecte()) this.charger();

    // Open form pre-filled when arriving from fiche-pharmacie
    this.route.queryParams.subscribe(params => {
      const pharmacyId = params['pharmacyId'] ? Number(params['pharmacyId']) : null;
      const medicineId = params['medicineId'] ? Number(params['medicineId']) : null;
      const qty = params['qty'] ? Number(params['qty']) : 1;

      if (pharmacyId && medicineId) {
        this.prefilledMedicineId.set(medicineId);
        this.prefilledPharmacyId.set(pharmacyId);
        this.prefilledQty = qty;
        this.form = { doctorName: '', issueDate: '' };
        this.fichierChoisi.set(null);
        this.erreurFormulaire.set('');
        this.formulaireOuvert.set(true);
        // Pre-load pharmacy name
        this.loadPharmacieName(pharmacyId);
      }
    });
  }

  protected charger() {
    this.chargement.set(true);
    this.erreur.set('');
    this.service.mesOrdonnances().subscribe({
      next: (page) => {
        this.ordonnances.set(page.content);
        this.chargement.set(false);
        const ids = new Set<number>();
        page.content.forEach(o => o.items.forEach(i => { if (i.pharmacyId) ids.add(i.pharmacyId); }));
        ids.forEach(id => this.loadPharmacieName(id));
      },
      error: (e) => {
        this.erreur.set(e?.status === 401 ? 'Session expirée. Reconnectez-vous.' : 'Service temporairement indisponible.');
        this.chargement.set(false);
      },
    });
  }

  private loadPharmacieName(id: number) {
    if (this.pharmacyNames.has(id)) return;
    this.pharmacieService.get(id).subscribe({ next: (p) => { this.pharmacyNames.set(id, p.nom); } });
  }

  protected fermerFormulaire() {
    this.formulaireOuvert.set(false);
    this.prefilledMedicineId.set(null);
    this.prefilledPharmacyId.set(null);
  }

  protected onFichier(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) this.fichierChoisi.set(f);
  }

  protected soumettre() {
    this.erreurFormulaire.set('');
    if (!this.form.doctorName.trim()) { this.erreurFormulaire.set('Le nom du médecin est obligatoire.'); return; }
    if (!this.form.issueDate) { this.erreurFormulaire.set("La date est obligatoire."); return; }
    if (!this.fichierChoisi()) { this.erreurFormulaire.set("Veuillez joindre le document."); return; }

    const medicineId = this.prefilledMedicineId();
    const pharmacyId = this.prefilledPharmacyId();
    if (!medicineId || !pharmacyId) { this.erreurFormulaire.set("Médicament ou pharmacie manquant."); return; }

    const items: OrdonnanceItem[] = [{
      medicineId,
      prescribedQuantity: this.prefilledQty,
      durationInDays: this.prefilledDuration,
      pharmacyId,
    }];

    this.envoi.set(true);
    this.service.creer({ doctorName: this.form.doctorName.trim(), issueDate: this.form.issueDate, items }, this.fichierChoisi()!).subscribe({
      next: (nouvelle) => {
        this.ordonnances.update(list => [nouvelle, ...list]);
        this.formulaireOuvert.set(false);
        this.envoi.set(false);
        this.prefilledMedicineId.set(null);
        this.prefilledPharmacyId.set(null);
      },
      error: (e) => {
        this.erreurFormulaire.set(e?.error?.message ?? "Erreur lors de l'envoi.");
        this.envoi.set(false);
      },
    });
  }

  protected supprimer(id: string) {
    if (!confirm('Supprimer cette ordonnance ?')) return;
    this.service.supprimer(id).subscribe({
      next: () => this.ordonnances.update(list => list.filter(o => o.id !== id)),
      error: () => alert('Impossible de supprimer.'),
    });
  }

  protected ouvrirChangePharmacie(prescriptionId: string, medicineId: number) {
    this.changePharmacie.set({ prescriptionId, medicineId });
    this.nouvellePharmacieId.set(null);
    this.erreurChangement.set('');
    this.disponibilites.set([]);
    this.pharmacieService.disponibilites(medicineId).subscribe({
      next: (list) => this.disponibilites.set(list),
      error: () => this.disponibilites.set([]),
    });
  }

  protected fermerChangePharmacie() { this.changePharmacie.set(null); }

  protected confirmerChangement() {
    const ctx = this.changePharmacie();
    const newId = this.nouvellePharmacieId();
    if (!ctx || !newId) return;
    this.envoiChangement.set(true);
    this.erreurChangement.set('');
    this.service.changerPharmacie(ctx.prescriptionId, ctx.medicineId, newId).subscribe({
      next: (updated) => {
        this.ordonnances.update(list => list.map(o => o.id === ctx.prescriptionId ? updated : o));
        this.changePharmacie.set(null);
        this.envoiChangement.set(false);
        this.loadPharmacieName(newId);
      },
      error: (e) => { this.erreurChangement.set(e?.error?.message ?? 'Erreur.'); this.envoiChangement.set(false); },
    });
  }

  protected nomMed(id: number): string { return this.medService.libelle(id) || `Médicament #${id}`; }
  protected nomPharmacie(id: number): string { return this.pharmacyNames.get(id) ?? `Pharmacie #${id}`; }
  protected nbParStatut(s: StatutOrdonnance): number { return this.ordonnances().filter(o => o.validationStatus === s).length; }
  protected libelle(s: string | undefined): string {
    return ({ PENDING: 'En attente', VALIDATED: 'Validée', REJECTED: 'Refusée' } as Record<string, string>)[s ?? 'PENDING'] ?? 'En attente';
  }
}
