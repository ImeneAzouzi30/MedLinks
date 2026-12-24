package tn.esprit.user.dto;

import org.junit.jupiter.api.Test;
import tn.esprit.user.entity.Role;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

class UserDtoTest {

    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void leMotDePasseEstLuMaisJamaisRenvoye() {
        UserDto dto = new UserDto(1L, "test@exemple.tn", "secret-de-test", "Test", "Test", null, Role.PATIENT);
        assertThat(json.writeValueAsString(dto)).doesNotContain("motDePasse", "secret-de-test");
        assertThat(json.readValue("{\"motDePasse\":\"abc\"}", UserDto.class).getMotDePasse()).isEqualTo("abc");
    }
}
