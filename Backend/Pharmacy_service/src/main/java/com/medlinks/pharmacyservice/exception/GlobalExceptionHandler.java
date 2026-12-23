package com.medlinks.pharmacyservice.exception;

import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import java.util.*;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<Map<String, Object>> notFound(NotFoundException e) {
        return corps(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<Map<String, Object>> conflit(ConflictException e) {
        return corps(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler({IllegalArgumentException.class, MethodArgumentNotValidException.class})
    public ResponseEntity<Map<String, Object>> invalide(Exception e) {
        String msg = e instanceof MethodArgumentNotValidException m
                ? m.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + " : " + f.getDefaultMessage())
                .reduce((a, b) -> a + " ; " + b).orElse("Données invalides")
                : e.getMessage();
        return corps(HttpStatus.BAD_REQUEST, msg);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> tropLourd(MaxUploadSizeExceededException e) {
        return corps(HttpStatus.BAD_REQUEST, "Le fichier dépasse 5 Mo");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> parametre(MethodArgumentTypeMismatchException e) {
        return corps(HttpStatus.BAD_REQUEST, "Valeur invalide pour " + e.getName());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> illisible(HttpMessageNotReadableException e) {
        return corps(HttpStatus.BAD_REQUEST, "Le corps de la requête est absent ou mal écrit");
    }

    private ResponseEntity<Map<String, Object>> corps(HttpStatus s, String message) {
        return ResponseEntity.status(s).body(Map.of(
                "status", s.value(), "erreur", s.getReasonPhrase(), "message", message));
    }
}