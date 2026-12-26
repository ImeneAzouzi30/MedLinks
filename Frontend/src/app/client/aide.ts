import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { Bandeau } from '../partage/bandeau';

/** Questions fréquentes et contact. */
@Component({
  selector: 'app-aide',
  imports: [Bandeau, RouterLink],
  template: `
    <app-bandeau titre="Aide et contact" sousTitre="Réserver, retirer, annuler" />
    <div class="cadre page">
      <h2>Questions fréquentes</h2>
      @for (q of questions; track q.titre) {
        <details><summary>{{ q.titre }}</summary><p>{{ q.reponse }}</p></details>
      }
      <h2 id="contact">Contact</h2>
      <p><strong>Pour une réservation ou un médicament,</strong> appelez la pharmacie : son numéro est sur sa fiche et dans «&nbsp;Mes&nbsp;réservations&nbsp;».</p>
      <a class="btn" routerLink="/recherche">Voir les pharmacies</a>
      @if (contact) {<p class="equipe"><strong>Pour le site,</strong> écrivez à l’équipe : <a [href]="'mailto:' + contact">{{ contact }}</a></p>}
    </div>
  `,
  styles: `
    h2 { margin: 36px 0 10px; font-size: 26px; scroll-margin-top: 20px; }
    h2:first-child { margin-top: 0; }
    p { max-width: 760px; line-height: 1.6; font-size: 17px; margin: 0 0 12px; }
    .equipe { margin-top: 20px; }
    details { max-width: 860px; margin-bottom: 12px; border-radius: 26px; background: var(--pate); box-shadow: var(--relief-petit); }
    summary { padding: 16px 22px; border-radius: 26px; font: 700 18px var(--titres); color: var(--nuit); }
    details p { padding: 0 22px 18px; margin: 0; }
  `,
})
export class Aide {
  protected readonly contact = environment.contact;
  protected readonly questions = [
    { titre: 'Comment réserver un médicament ?', reponse: 'Cherchez le médicament, choisissez une pharmacie qui l’a en stock, puis réservez. Il faut un compte client pour envoyer la réservation.' },
    { titre: 'Puis-je demander à plusieurs pharmacies ?', reponse: 'Oui. Envoyez la même demande à plusieurs pharmacies. Quand l’une accepte, le site vous propose d’annuler les autres.' },
    { titre: 'Combien de temps ma réservation est-elle gardée ?', reponse: 'Vos boîtes sont mises de côté quand le pharmacien confirme, en général en moins de 3 heures d’ouverture. Vous avez ensuite 3 heures d’ouverture pour venir : la date limite est écrite sur votre réservation. Après, les boîtes reviennent en stock.' },
    { titre: 'Que dois-je présenter à la pharmacie ?', reponse: 'Le code affiché dans « Mes réservations », et l’original de votre ordonnance si le médicament en demande une.' },
    { titre: 'Comment joindre mon ordonnance ?', reponse: 'Au moment de réserver : ajoutez une photo ou un PDF, ou choisissez une ordonnance déjà déposée. La même peut servir à plusieurs médicaments et à plusieurs pharmacies.' },
    { titre: 'Puis-je annuler ?', reponse: 'Oui, jusqu’au retrait, depuis « Mes réservations ». Les boîtes retournent alors dans le stock de la pharmacie.' },
    { titre: 'Mon médicament est en rupture partout. Que faire ?', reponse: 'La recherche affiche les équivalents en stock quand il y en a. Vous pouvez aussi demander à être prévenu de son retour.' },
    { titre: 'Puis-je payer en ligne ?', reponse: 'Non. MedLinks sert seulement à réserver : vous réglez directement à la pharmacie.' },
  ];
}
