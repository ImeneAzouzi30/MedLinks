package com.medlinks.prescription.config;

import com.medlinks.prescription.client.UserClient;
import com.medlinks.prescription.exception.ForbiddenException;
import com.medlinks.prescription.exception.ServiceUnavailableException;
import feign.FeignException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * L'utilisateur est la personne connectée : son numéro et son rôle viennent du jeton Keycloak.
 * Les en-têtes X-User-Id et X-User-Role sont facultatifs et ne sont acceptés que s'ils
 * correspondent au jeton, sinon un client lirait les ordonnances d'un autre.
 */
@Component
public class IdentityInterceptor implements HandlerInterceptor {

    private static final Map<String, String> ROLES = Map.of("PHARMACIST", "PHARMACIEN", "ADMIN", "ADMIN");

    private final UserClient userClient;
    // sujet du jeton, numéro de compte : ce lien ne change jamais
    private final Map<String, Long> accounts = new ConcurrentHashMap<>();

    public IdentityInterceptor(@Lazy UserClient userClient) {
        this.userClient = userClient;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String role = request.getHeader("X-User-Role");
        if (role != null && !"PATIENT".equalsIgnoreCase(role)) {
            String keycloakRole = ROLES.get(role.toUpperCase());
            if (keycloakRole == null || !request.isUserInRole(keycloakRole)) {
                throw new ForbiddenException("Ce rôle n'est pas le vôtre");
            }
        }
        String header = request.getHeader("X-User-Id");
        Long id;
        if (header != null) {
            id = parse(header);
            checkAccount(request.getRemoteUser(), id);
        } else {
            id = currentAccount(request.getRemoteUser());
        }
        request.setAttribute("userId", id);
        request.setAttribute("userRole", role != null ? role : roleOf(request));
        return true;
    }

    private String roleOf(HttpServletRequest request) {
        if (request.isUserInRole("ADMIN")) return "ADMIN";
        return request.isUserInRole("PHARMACIEN") ? "PHARMACIST" : "PATIENT";
    }

    private Long currentAccount(String subject) {
        Long known = accounts.get(subject);
        if (known != null) return known;
        Long id;
        try {
            id = ((Number) userClient.getCurrentUser().get("id")).longValue();
        } catch (FeignException.NotFound ex) {
            throw new ForbiddenException("Aucun compte MedLinks pour cet utilisateur");
        } catch (FeignException ex) {
            throw new ServiceUnavailableException("Le service des utilisateurs est indisponible, réessayez plus tard", ex);
        }
        accounts.put(subject, id);
        return id;
    }

    private void checkAccount(String subject, Long id) {
        Long known = accounts.get(subject);
        if (known == null) {
            try {
                userClient.getUserById(id);
            } catch (FeignException.Forbidden | FeignException.Unauthorized ex) {
                throw new ForbiddenException("Ce compte n'est pas le vôtre");
            } catch (FeignException ex) {
                throw new ServiceUnavailableException("Le service des utilisateurs est indisponible, réessayez plus tard", ex);
            }
            accounts.put(subject, id);
        } else if (!known.equals(id)) {
            throw new ForbiddenException("Ce compte n'est pas le vôtre");
        }
    }

    private Long parse(String id) {
        try {
            return Long.valueOf(id.trim());
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("X-User-Id doit être un nombre");
        }
    }
}
