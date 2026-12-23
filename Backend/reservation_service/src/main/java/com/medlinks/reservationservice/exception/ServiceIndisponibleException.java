package com.medlinks.reservationservice.exception;

public class ServiceIndisponibleException extends RuntimeException {
    public ServiceIndisponibleException(String message) { super(message); }
}
