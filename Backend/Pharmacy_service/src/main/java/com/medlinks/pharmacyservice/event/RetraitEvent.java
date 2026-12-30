package com.medlinks.pharmacyservice.event;

/** Message « medicine.withdrawn » de medicine-service. */
public record RetraitEvent(Long medicineId, String name, String motif) {}
