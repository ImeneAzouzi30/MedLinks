package com.medlinks.pharmacyservice.event;

import com.medlinks.pharmacyservice.entity.TypeNotification;
import com.medlinks.pharmacyservice.repository.StockRepository;
import com.medlinks.pharmacyservice.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Un médicament retiré du marché : chaque pharmacie qui l'a dans son stock est prévenue. */
@Component
@RequiredArgsConstructor
public class RetraitListener {
    private final StockRepository stocks;
    private final NotificationService notifications;

    @Transactional
    @RabbitListener(queues = RetraitRabbitConfig.FILE_RETRAITS)
    public void retire(RetraitEvent e) {
        if (e.medicineId() == null) throw new IllegalArgumentException("Événement de retrait incomplet : " + e);
        String message = e.name() + " est retiré du marché. Motif : " + e.motif() + ". Ne le délivrez plus.";
        String texte = message.length() > 255 ? message.substring(0, 255) : message;
        stocks.findByMedicamentId(e.medicineId())
                .forEach(s -> notifications.notifier(s.getPharmacie().getId(), TypeNotification.RETRAIT, texte));
    }
}
