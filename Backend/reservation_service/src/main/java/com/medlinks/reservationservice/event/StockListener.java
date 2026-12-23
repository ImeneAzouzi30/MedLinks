package com.medlinks.reservationservice.event;

import com.medlinks.reservationservice.service.ReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class StockListener {
    private final ReservationService service;

    @RabbitListener(queues = RabbitConfig.FILE_STOCKS)
    public void recevoir(StockEvent e) { service.traiterReponseStock(e); }
}
