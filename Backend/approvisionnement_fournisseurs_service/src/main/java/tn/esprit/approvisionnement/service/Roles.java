package tn.esprit.approvisionnement.service;

import tn.esprit.approvisionnement.exception.ForbiddenException;
import java.util.Arrays;

public final class Roles {
    private Roles() {}
    public static void require(String role, String... allowed) {
        if (role == null || !Arrays.asList(allowed).contains(role))
            throw new ForbiddenException("Rôle non autorisé : " + role);
    }
}