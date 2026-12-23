package com.medlinks.pharmacyservice.dto;

import com.medlinks.pharmacyservice.entity.TypeNotification;
import java.time.LocalDateTime;

public record NotificationResponse(
        Long id, TypeNotification type, String message, LocalDateTime date, boolean lue) {}
