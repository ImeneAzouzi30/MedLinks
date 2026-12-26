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
 * Les en-têtes X-User-Id et X-User-Role viennent du navigateur : ils ne sont acceptés
 * que s'ils correspondent au jeton Keycloak, sinon un client lirait les ordonnances d'un autre.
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
        String id = request.getHeader("X-User-Id");
        if (id != null) {
            checkAccount(request.getRemoteUser(), parse(id));
        }
        return true;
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
