package com.medlinks.prescription.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medlinks.prescription.dto.PrescriptionCreateRequest;
import com.medlinks.prescription.dto.PrescriptionUpdateRequest;
import com.medlinks.prescription.exception.GlobalExceptionHandler;
import com.medlinks.prescription.service.PrescriptionService;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Swagger a les champs du formulaire du site ; le JSON envoyé par le site reste accepté. */
class PrescriptionFormTest {

    private final PrescriptionService service = mock(PrescriptionService.class);
    private final MockMvc mvc = MockMvcBuilders
            .standaloneSetup(new PrescriptionController(service, new ObjectMapper().findAndRegisterModules(),
                    Validation.buildDefaultValidatorFactory().getValidator()))
            .setControllerAdvice(new GlobalExceptionHandler()).build();
    private final MockMultipartFile file = new MockMultipartFile("file", "o.pdf", "application/pdf", "x".getBytes());

    private MockMultipartHttpServletRequestBuilder as(MockMultipartHttpServletRequestBuilder request) {
        request.requestAttr("userId", 4L).requestAttr("userRole", "PATIENT");
        return request;
    }

    @Test
    void createsFromTheFields() throws Exception {
        mvc.perform(as(multipart("/api/prescriptions").file(file))
                .param("doctorName", "Ben Ali").param("issueDate", "2026-01-15")).andExpect(status().isCreated());
        ArgumentCaptor<PrescriptionCreateRequest> sent = ArgumentCaptor.forClass(PrescriptionCreateRequest.class);
        verify(service).createPrescription(eq(4L), sent.capture(), notNull());
        assertEquals("Ben Ali", sent.getValue().getDoctorName());
        assertEquals(LocalDate.of(2026, 1, 15), sent.getValue().getIssueDate());
    }

    @Test
    void createsFromTheJsonOfTheSite() throws Exception {
        mvc.perform(as(multipart("/api/prescriptions").file(file))
                .param("data", "{\"doctorName\":\"Ben Ali\",\"issueDate\":\"2026-01-15\",\"items\":[]}"))
                .andExpect(status().isCreated());
        verify(service).createPrescription(eq(4L), any(), notNull());
    }

    @Test
    void refusesMissingOrWrongFields() throws Exception {
        mvc.perform(as(multipart("/api/prescriptions").file(file)).param("issueDate", "2026-01-15"))
                .andExpect(status().isBadRequest());
        mvc.perform(as(multipart("/api/prescriptions").file(file)).param("doctorName", "Ben Ali").param("issueDate", "aaa"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    @Test
    void updatesWithoutFileNorMedicines() throws Exception {
        mvc.perform(as(multipart(HttpMethod.PUT, "/api/prescriptions/p1"))
                .param("doctorName", "Trabelsi").param("issueDate", "2026-01-16")
                // ce que Swagger envoie quand aucun fichier n'est choisi
                .param("file", "")).andExpect(status().isOk());
        ArgumentCaptor<PrescriptionUpdateRequest> sent = ArgumentCaptor.forClass(PrescriptionUpdateRequest.class);
        verify(service).updatePrescription(eq("p1"), eq(4L), sent.capture(), isNull());
        assertNull(sent.getValue().getItems());
    }
}
