package tn.esprit.user.config;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class TokenBlacklist {

    private final Map<String, Instant> revoques = new ConcurrentHashMap<>();

    public void revoquer(String jti, Instant expiration) {
        if (jti == null) return;
        revoques.values().removeIf(exp -> exp.isBefore(Instant.now()));
        revoques.put(jti, expiration != null ? expiration : Instant.now().plusSeconds(3600));
    }

    public boolean estRevoque(String jti) {
        return jti != null && revoques.containsKey(jti);
    }
}