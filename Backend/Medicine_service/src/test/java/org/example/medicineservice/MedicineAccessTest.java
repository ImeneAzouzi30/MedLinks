package org.example.medicineservice;

import org.example.medicineservice.client.PharmacieEnStock;
import org.example.medicineservice.client.PharmacyClient;
import org.example.medicineservice.entity.Medicine;
import org.example.medicineservice.event.MedicineEventPublisher;
import org.example.medicineservice.repository.MedicineAlternativeRepository;
import org.example.medicineservice.repository.MedicineRepository;
import feign.FeignException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "eureka.client.register-with-eureka=false")
@AutoConfigureMockMvc
class MedicineAccessTest {
    private static final String PHOTO = "data:image/png;base64,AQID";

    @Autowired private MockMvc mvc;
    @MockitoBean private MedicineRepository medicines;
    @MockitoBean private MedicineAlternativeRepository alternatives;
    @MockitoBean private MedicineEventPublisher events;
    @MockitoBean private PharmacyClient pharmacies;
    private final Medicine doliprane = new Medicine();

    @BeforeEach
    void preparer() {
        doliprane.setId(1L);
        doliprane.setName("Doliprane");
        doliprane.setActiveIngredient("Paracétamol");
        doliprane.setDosage("500 mg");
        doliprane.setForm("Comprimé");
        doliprane.setImageUrl(PHOTO);
        when(medicines.findAll()).thenReturn(List.of(doliprane));
        when(medicines.findById(1L)).thenReturn(Optional.of(doliprane));
        when(medicines.save(any())).thenAnswer(i -> i.getArgument(0));
        when(medicines.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
    }

    private RequestPostProcessor role(String role) { return jwt().authorities(new SimpleGrantedAuthority("ROLE_" + role)); }

    private String corps(String image) {
        return "{\"name\":\"Doliprane\",\"activeIngredient\":\"Paracétamol\",\"dosage\":\"1 g\",\"form\":\"Comprimé\","
                + "\"prescriptionRequired\":false" + (image == null ? "" : ",\"imageUrl\":\"" + image + "\"") + "}";
    }

    @Test
    void lecturePubliqueMemeAvecUnJetonExpire() throws Exception {
        mvc.perform(get("/api/medicines").header("Authorization", "Bearer expire")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].imageUrl", startsWith("/api/medicines/1/image?v=")));
        mvc.perform(get("/api/medicines/1/image")).andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG)).andExpect(content().bytes(new byte[]{1, 2, 3}));
    }

    @Test
    void seulLAdministrateurModifie() throws Exception {
        for (var demande : List.of(post("/api/medicines"), put("/api/medicines/1"))) {
            mvc.perform(demande.contentType(MediaType.APPLICATION_JSON).content(corps(PHOTO))).andExpect(status().isUnauthorized());
        }
        mvc.perform(delete("/api/medicines/1").with(role("PHARMACIEN"))).andExpect(status().isForbidden());
        verify(medicines, never()).delete(any());
        mvc.perform(delete("/api/medicines/1").with(role("ADMIN"))).andExpect(status().isNoContent());
    }

    @Test
    void suppressionRefuseeSiEncoreEnStock() throws Exception {
        when(pharmacies.pharmaciesEnStock(1L)).thenReturn(List.of(new PharmacieEnStock(1L, "A"), new PharmacieEnStock(2L, "B")));
        mvc.perform(delete("/api/medicines/1").with(role("ADMIN"))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Suppression impossible : 2 pharmacies ont encore ce médicament en stock"));
        verify(medicines, never()).delete(any());
        verify(events, never()).deleted(any());
    }

    @Test
    void suppressionRefuseeSiPharmacieNeRepondPas() throws Exception {
        when(pharmacies.pharmaciesEnStock(1L)).thenThrow(mock(FeignException.ServiceUnavailable.class));
        mvc.perform(delete("/api/medicines/1").with(role("ADMIN"))).andExpect(status().isServiceUnavailable());
        verify(medicines, never()).delete(any());
    }

    @Test
    void sansNouvellePhotoLAncienneEstGardee() throws Exception {
        mvc.perform(put("/api/medicines/1").with(role("ADMIN")).contentType(MediaType.APPLICATION_JSON).content(corps(null)))
                .andExpect(status().isOk());
        assertThat(doliprane.getImageUrl()).isEqualTo(PHOTO);
        assertThat(doliprane.getDosage()).isEqualTo("1 g");
    }

    @Test
    void photoQuiNEstPasUneImageRefusee() throws Exception {
        for (String image : List.of("bonjour", "data:image/svg+xml;base64,AQID", "data:text/html;base64,AQID")) {
            mvc.perform(post("/api/medicines").with(role("ADMIN")).contentType(MediaType.APPLICATION_JSON).content(corps(image)))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.imageUrl").exists());
        }
    }

    @Test
    void doublonRefuse() throws Exception {
        when(medicines.existsByNameIgnoreCaseAndDosageIgnoreCaseAndFormIgnoreCase(anyString(), anyString(), anyString())).thenReturn(true);
        mvc.perform(post("/api/medicines").with(role("ADMIN")).contentType(MediaType.APPLICATION_JSON).content(corps(PHOTO)))
                .andExpect(status().isConflict());
    }
}
