package com.medlinks.pharmacyservice.event;

import com.medlinks.pharmacyservice.service.BlocageStockService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class ReservationListener {
    private final BlocageStockService service;
    private final RabbitTemplate rabbit;

    @RabbitListener(queues = RabbitConfig.FILE_RESERVATIONS)
    public void recevoir(ReservationEvent e) {
        // la transaction est terminée quand traiter() rend la main : on ne publie que du définitif
        StockEvent reponse = service.traiter(e);
        String cle = switch (reponse.type()) {
            case BlocageStockService.RESERVE -> "stock.reserved";
            case BlocageStockService.REFUSE -> "stock.refused";
            case BlocageStockService.REMIS -> "stock.collected";
            default -> "stock.released";
        };
        try {
            rabbit.convertAndSend(RabbitConfig.EXCHANGE, cle, reponse);
        } catch (AmqpException ex) {
            // Reservation_service redemandera la réponse
            log.warn("{} non publié pour la réservation {} : {}", reponse.type(), e.codeReservation(), ex.getMessage());
        }
    }
}
