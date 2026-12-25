package com.medlinks.pharmacyservice.event;

import com.medlinks.pharmacyservice.repository.AlerteStockRepository;
import com.medlinks.pharmacyservice.repository.StockRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Un médicament supprimé du catalogue quitte les stocks et les alertes des clients. */
@Component
@RequiredArgsConstructor
public class MedicamentListener {
    private final StockRepository stocks;
    private final AlerteStockRepository alertes;

    @Transactional
    @RabbitListener(queues = RabbitConfig.FILE_MEDICAMENTS)
    public void supprime(MedicamentEvent e) {
        if (e.medicineId() == null) throw new IllegalArgumentException("Événement de médicament incomplet : " + e);
        stocks.deleteByMedicamentId(e.medicineId());
        alertes.deleteByMedicamentId(e.medicineId());
    }
}
