package tn.esprit.approvisionnement.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.stream.Collectors;

/** Erreurs au format Problem Details (RFC 9457) : application/problem+json. */
@RestControllerAdvice
public class GlobalExceptionHandler {

    // « message » est ajouté pour le front, qui l'affiche
    private ProblemDetail probleme(HttpStatusCode statut, String message) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(statut, message);
        p.setProperty("message", message);
        return p;
    }

    @ExceptionHandler(NotFoundException.class)
    ProblemDetail introuvable(NotFoundException e) { return probleme(HttpStatus.NOT_FOUND, e.getMessage()); }

    @ExceptionHandler(ForbiddenException.class)
    ProblemDetail interdit(ForbiddenException e) { return probleme(HttpStatus.FORBIDDEN, e.getMessage()); }

    @ExceptionHandler(ConflictException.class)
    ProblemDetail conflit(ConflictException e) { return probleme(HttpStatus.CONFLICT, e.getMessage()); }

    @ExceptionHandler({OptimisticLockingFailureException.class, DataIntegrityViolationException.class})
    ProblemDetail donneesEnConflit(Exception e) {
        return probleme(HttpStatus.CONFLICT, "Les données ont changé ou existent déjà, réessayez");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail argument(IllegalArgumentException e) { return probleme(HttpStatus.BAD_REQUEST, e.getMessage()); }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalide(MethodArgumentNotValidException e) {
        return probleme(HttpStatus.BAD_REQUEST, e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + " : " + f.getDefaultMessage())
                .collect(Collectors.joining(" ; ")));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    ProblemDetail requete(Exception e) { return probleme(HttpStatus.BAD_REQUEST, "Requête invalide"); }

    @ExceptionHandler(MissingRequestHeaderException.class)
    ProblemDetail entete(MissingRequestHeaderException e) {
        return probleme(HttpStatus.UNAUTHORIZED, "En-tête manquant : " + e.getHeaderName());
    }

    // 502 et 503 levées quand le service médicament répond mal ou pas du tout
    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail distant(ResponseStatusException e) { return probleme(e.getStatusCode(), e.getReason()); }
}