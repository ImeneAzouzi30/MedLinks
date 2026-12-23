package com.medlinks.pharmacyservice.service;

import com.medlinks.pharmacyservice.event.DecisionPrise;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.*;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;

// désactivé tant que MAIL_HOST n'est pas défini
@Service
@Slf4j
public class EmailService {
    private final ObjectProvider<JavaMailSender> serveur;
    private final String hote;
    private final String expediteur;
    private final String site;

    public EmailService(ObjectProvider<JavaMailSender> serveur, @Value("${spring.mail.host}") String hote,
                        @Value("${mail.expediteur}") String expediteur, @Value("${mail.site}") String site) {
        this.serveur = serveur;
        this.hote = hote;
        this.expediteur = expediteur;
        this.site = site;
    }

    // après l'enregistrement de la décision, et sans faire attendre l'administrateur
    @Async
    @TransactionalEventListener
    public void envoyer(DecisionPrise d) {
        if (hote.isBlank() || d.email() == null) return;
        SimpleMailMessage m = new SimpleMailMessage();
        m.setFrom(expediteur);
        m.setTo(d.email());
        m.setSubject(d.validee() ? "MedLinks : votre pharmacie est validée" : "MedLinks : votre pharmacie est rejetée");
        m.setText(d.validee()
                ? "Bonjour,\n\n" + d.pharmacie() + " est validée. Les clients peuvent la voir et réserver.\n\n" + site + "/pharmacien"
                : "Bonjour,\n\n" + d.pharmacie() + " est rejetée.\nMotif : " + d.motif()
                        + "\n\nCorrigez votre fiche puis renvoyez-la : " + site + "/pharmacien/fiche");
        try {
            serveur.getObject().send(m);
        } catch (MailException e) {
            // la décision reste visible dans les notifications du site
            log.error("E-mail de décision non envoyé pour {}", d.pharmacie(), e);
        }
    }
}
