import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { MedicineService } from '../medicine/core/medicine.service';
import { CarteOffre } from '../offres/carte-offre';
import { OffreService } from '../offres/offre.service';
import { Attente } from '../partage/attente';
import { charger } from '../services/chargement';

/** Aperçu des offres sur l'accueil : le backend renvoie celles que le rôle a le droit de voir. */
@Component({
  selector: 'app-offres-accueil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Attente, CarteOffre, RouterLink],
  template: `
    <section class="cadre">
      <div class="titre">
        <div>
          <h2>{{ textes().titre }}</h2>
          <p>{{ textes().texte }}</p>
        </div>
        <a class="btn clair" [routerLink]="lienOffres()">{{ textes().tout }}</a>
      </div>

      @if (offres.donnees()) {
        <div class="med-zone grille">
          @for (o of apercu(); track o.id) {
            <app-carte-offre [offre]="o" [catalogue]="catalogue.donnees() ?? []">
              @if (peutReserver()) {
                <a class="btn" [routerLink]="lienOffres()" [queryParams]="{ q: o.medicamentNom }" [attr.aria-label]="'Réserver ' + o.medicamentNom">Réserver</a>
              }
            </app-carte-offre>
          } @empty {
            <p>Aucune offre pour le moment.</p>
          }
        </div>
      } @else if (offres.erreur()) {
        <p class="gris" role="status">Les offres ne sont pas disponibles. {{ offres.erreur() }}</p>
      } @else {
        <app-attente titre="Chargement des offres" />
      }
    </section>
  `,
  styles: `
    section { padding-top: 64px; }
    .titre { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 14px 28px; margin-bottom: 24px; }
    h2 { margin: 0; font-size: 36px; line-height: 1.1; }
    .titre p { margin: 8px 0 0; font-size: 18px; color: var(--gris); }
    .grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 20px; margin: 0; padding: 0; }
  `,
})
export class OffresAccueil {
  protected readonly auth = inject(AuthService);
  private readonly service = inject(OffreService);
  private readonly medicaments = inject(MedicineService);

  private readonly role = computed(() => (this.auth.profil() ? sessionStorage.getItem('role') : null));
  protected readonly textes = computed(() => {
    const role = this.role();
    if (role === 'FOURNISSEUR') return { titre: 'Mes offres', texte: 'Ce que vous proposez en ce moment.', tout: 'Gérer mes offres' };
    const tout = 'Voir toutes les offres';
    if (role === 'ADMIN') return { titre: 'Offres des fournisseurs', texte: 'Les dernières offres publiées.', tout };
    if (role === 'PHARMACIEN' || role === 'RESPONSABLE_PHARMACIE')
      return { titre: 'Offres des laboratoires', texte: 'À réserver pour votre pharmacie.', tout };
    return { titre: 'Offres solidaires', texte: 'Des médicaments donnés ou à petit prix.', tout };
  });
  protected readonly lienOffres = computed(() => {
    const role = this.role();
    if (role === 'PHARMACIEN' || role === 'RESPONSABLE_PHARMACIE') return '/pharmacien/offres';
    return role === 'FOURNISSEUR' ? '/fournisseur' : '/offres';
  });
  // ni visiteur, ni fournisseur, ni administrateur
  protected readonly peutReserver = computed(() => !!this.role() && this.role() !== 'ADMIN' && this.role() !== 'FOURNISSEUR');

  protected readonly catalogue = charger(() => this.medicaments.findAll());
  protected readonly offres = charger(() => (this.role() === 'FOURNISSEUR' ? this.service.mesOffres() : this.service.disponibles()));
  protected readonly apercu = computed(() => (this.offres.donnees() ?? []).slice(0, 4));
}