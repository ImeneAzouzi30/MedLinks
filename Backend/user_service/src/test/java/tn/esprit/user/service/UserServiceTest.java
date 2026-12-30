package tn.esprit.user.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.user.entity.Role;
import tn.esprit.user.entity.User;
import tn.esprit.user.repository.UserRepository;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import tn.esprit.user.client.ReservationClient;
class UserServiceTest {

    private final UserRepository repo = mock(UserRepository.class);
    private final KeycloakService keycloak = mock(KeycloakService.class);
    private final ReservationClient reservations = mock(ReservationClient.class);

    private final UserService service =
            new UserService(repo, keycloak, reservations);
    private User user(Role role) {
        User u = new User();
        u.setEmail("test@exemple.tn");
        u.setMotDePasse("motdepasse-de-test");
        u.setRole(role);
        when(repo.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(keycloak.creer(any(User.class))).thenReturn("kc-1");
        return u;
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"ADMIN", "RESPONSABLE_PHARMACIE"})
    void inscriptionRefuseLesRolesReserves(Role role) {
        assertThatThrownBy(() -> service.ajouterUser(user(role)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
        verifyNoInteractions(keycloak);
        verify(repo, never()).save(any());
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"PATIENT", "PHARMACIEN", "FOURNISSEUR"})
    void inscriptionAccepteLesRolesPublics(Role role) {
        assertThat(service.ajouterUser(user(role)).getRole()).isEqualTo(role);
        verify(keycloak).donnerRole("kc-1", role.name());
    }

    @Test
    void inscriptionSansRoleDonnePatient() {
        assertThat(service.ajouterUser(user(null)).getRole()).isEqualTo(Role.PATIENT);
    }

    @Test
    void changerRoleMetAJourKeycloakEtLaBase() {
        User u = user(Role.PATIENT);
        u.setKeycloakId("kc-1");
        when(repo.findById(1L)).thenReturn(Optional.of(u));
        assertThat(service.changerRole(1L, Role.ADMIN).getRole()).isEqualTo(Role.ADMIN);
        verify(keycloak).changerRole("kc-1", Role.PATIENT, Role.ADMIN);
        verify(repo).save(u);
    }

    @Test
    void emailDejaPrisRefuseSaufLeSien() {
        User autre = user(Role.PATIENT);
        autre.setId(9L);
        when(repo.findByEmailIgnoreCase("test@exemple.tn")).thenReturn(Optional.of(autre));
        when(repo.findById(9L)).thenReturn(Optional.of(autre));
        assertThatThrownBy(() -> service.ajouterUser(user(Role.PATIENT)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        User moi = user(Role.PATIENT);
        moi.setId(9L);
        assertThat(service.update(moi).getId()).isEqualTo(9L);
        verify(keycloak, never()).creer(any());
    }

    @Test
    void inscriptionSansMotDePasseRefusee() {
        User u = user(Role.PATIENT);
        u.setMotDePasse(" ");
        assertThatThrownBy(() -> service.ajouterUser(u)).isInstanceOf(ResponseStatusException.class);
        verifyNoInteractions(keycloak);
    }

    @Test
    void leCompteConnecteVientDuJeton() {
        User moi = new User();
        when(repo.findByKeycloakId("kc-1")).thenReturn(Optional.of(moi));
        assertThat(service.getUserConnecte("kc-1")).isSameAs(moi);
        assertThatThrownBy(() -> service.getUserConnecte("inconnu"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }
}
