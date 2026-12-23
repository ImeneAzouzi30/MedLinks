package com.medlinks.reservationservice.exception;

public class ConflictException extends RuntimeException {
    public ConflictException(String message) { super(message); }
}
