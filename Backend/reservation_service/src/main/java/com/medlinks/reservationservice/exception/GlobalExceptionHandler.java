package com.medlinks.reservationservice.exception;

import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(NotFoundException.class)
    public ProblemDetail notFound(NotFoundException e) {
        return corps(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    public ProblemDetail conflit(ConflictException e) {
        return corps(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ProblemDetail modificationSimultanee(OptimisticLockingFailureException e) {
        return corps(HttpStatus.CONFLICT, "La réservation vient d'être modifiée, réessayez");
    }

    @ExceptionHandler(ServiceIndisponibleException.class)
    public ProblemDetail indisponible(ServiceIndisponibleException e) {
        return corps(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
    }

    @ExceptionHandler({IllegalArgumentException.class, MethodArgumentNotValidException.class})
    public ProblemDetail invalide(Exception e) {
        String msg = e instanceof MethodArgumentNotValidException m
                ? m.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + " : " + f.getDefaultMessage())
                .reduce((a, b) -> a + " ; " + b).orElse("Données invalides")
                : e.getMessage();
        return corps(HttpStatus.BAD_REQUEST, msg);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail parametre(MethodArgumentTypeMismatchException e) {
        return corps(HttpStatus.BAD_REQUEST, "Valeur invalide pour " + e.getName());
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ProblemDetail parametreAbsent(MissingServletRequestParameterException e) {
        return corps(HttpStatus.BAD_REQUEST, "Paramètre obligatoire : " + e.getParameterName());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail illisible(HttpMessageNotReadableException e) {
        return corps(HttpStatus.BAD_REQUEST, "Le corps de la requête est absent ou mal écrit");
    }

    // format standard « Problem Details » (RFC 9457) ; le site lit aussi le champ message
    private ProblemDetail corps(HttpStatus s, String message) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(s, message);
        p.setTitle(s.getReasonPhrase());
        p.setProperty("message", message);
        return p;
    }
}
