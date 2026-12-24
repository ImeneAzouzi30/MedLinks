package tn.esprit.user.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import tn.esprit.user.entity.Role;

import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class UserDtoValidationTest {
    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private Set<String> fautes(String email, String motDePasse, String prenom, String telephone) {
        return validator.validate(new UserDto(null, email, motDePasse, prenom, "Ben Salah", telephone, Role.PATIENT))
                .stream().map(v -> v.getPropertyPath().toString()).collect(Collectors.toSet());
    }

    @Test
    void saisieCorrecteAcceptee() {
        assertThat(fautes("a@b.tn", "12345678", "Zoé-Anne", "20 000 000")).isEmpty();
        assertThat(fautes("a@b.tn", "12345678", "ليلى", "+216 20000000")).isEmpty();
        // modification du profil sans changer le mot de passe
        assertThat(fautes("a@b.tn", null, "Ali", "20000000")).isEmpty();
    }

    @Test
    void chaqueFauteEstIndiquee() {
        assertThat(fautes("abc", "a", "kl;m;", "abc"))
                .containsExactlyInAnyOrder("email", "motDePasse", "prenom", "telephone");
        assertThat(fautes("", "12345678", "", "")).containsExactlyInAnyOrder("email", "prenom", "telephone");
    }
}
