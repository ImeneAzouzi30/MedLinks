package com.medlinks.reservationservice.service;

import com.medlinks.reservationservice.dto.NotificationResponse;
import com.medlinks.reservationservice.entity.*;
import com.medlinks.reservationservice.repository.*;
import org.junit.jupiter.api.Test;
import java.time.*;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class NotificationServiceTest {
    private final NotificationRepository repo = mock(NotificationRepository.class);
    private final ReservationRepository reservations = mock(ReservationRepository.class);
    private final NotificationDirecte direct = mock(NotificationDirecte.class);
    private final NotificationService service = new NotificationService(repo, reservations, direct, Clock.systemUTC());

    private Notification notification(TypeNotification type, String code) {
        Notification n = new Notification();
        n.setType(type);
        n.setCodeReservation(code);
        return n;
    }

    @Test
    void confirmationNEstPlusSignaleeQuandLaReservationEstTerminee() {
        Reservation confirmee = new Reservation();
        confirmee.setCode("R-B");
        confirmee.setStatut(StatutReservation.CONFIRMEE);
        when(reservations.desPaniers(any(), any())).thenReturn(List.of(confirmee));
        when(repo.findTop100ByDestinataireAndDestinataireIdOrderByIdDesc(Destinataire.CLIENT, 7L)).thenReturn(List.of(
                notification(TypeNotification.ANNULEE, "R-A"), notification(TypeNotification.CONFIRMEE, "R-A"),
                notification(TypeNotification.CONFIRMEE, "R-B"), notification(TypeNotification.NOUVELLE, "R-B")));
        assertThat(service.lister(7L, null)).extracting(NotificationResponse::lue)
                .containsExactly(false, true, false, true);
    }
}
