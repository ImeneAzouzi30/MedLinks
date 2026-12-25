import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Bandeau } from '../partage/bandeau';

@Component({
  selector: 'app-mentions-legales',
  imports: [Bandeau, RouterLink],
  template: `
    <app-bandeau titre="Mentions légales" sousTitre="Le projet, vos données et les sources" />
    <div class="cadre page">
      <h2>Le site</h2>
      <p>MedLinks est un projet étudiant, sans but commercial. Les pharmacies, les stocks et les horaires affichés servent à la démonstration.</p>
      <h2>Informations sur les médicaments</h2>
      <p>Les fiches ne remplacent ni la notice, ni l’avis d’un médecin ou d’un pharmacien. Ne changez pas de traitement sans leur accord.</p>
      <h2>Vos données</h2>
      <p>Votre compte contient votre nom, votre prénom, votre adresse e-mail, votre téléphone et votre rôle. Vos réservations y sont rattachées. Le pharmacien voit le code et les médicaments réservés, pas votre nom.</p>
      <p>Votre navigateur garde votre panier et votre connexion pour faire fonctionner le site.</p>
      <p>Pour modifier vos informations, ouvrez « Mon profil ». Pour toute autre demande, consultez la page <a routerLink="/aide" fragment="contact">Contact</a>.</p>
      <h2>Sources</h2>
      <p>Cartes et recherche d’adresses : © les contributeurs d’<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>.</p>
      <p>Photos de démonstration des médicaments : Wikimedia Commons, sous la licence choisie par chaque auteur. Les marques appartiennent à leurs propriétaires.</p>
    </div>
  `,
  styles: `
    h2 { margin: 36px 0 10px; font-size: 26px; scroll-margin-top: 20px; }
    h2:first-child { margin-top: 0; }
    p { max-width: 760px; line-height: 1.6; font-size: 17px; margin: 0 0 12px; }
  `,
})
export class MentionsLegales {}
