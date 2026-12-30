package com.medlinks.prescription.config;

import com.medlinks.prescription.client.UserClient;
import com.medlinks.prescription.exception.ForbiddenException;
import com.medlinks.prescription.exception.ServiceUnavailableException;
import feign.FeignException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

class IdentityInterceptorTest {

    private final UserClient users = mock(UserClient.class);
    private final IdentityInterceptor interceptor = new IdentityInterceptor(users);

    private boolean call(String id, String role, String... realRoles) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteUser("sujet-1");
        for (String r : realRoles) request.addUserRole(r);
        request.addHeader("X-User-Id", id);
        request.addHeader("X-User-Role", role);
        return interceptor.preHandle(request, null, null);
    }

    @Test
    void acceptsOwnAccountAndAsksOnlyOnce() {
        when(users.getUserById(4L)).thenReturn(Map.of("id", 4));
        assertTrue(call("4", "PATIENT"));
        assertTrue(call("4", "PATIENT"));
        verify(users, times(1)).getUserById(4L);
        assertThrows(ForbiddenException.class, () -> call("5", "PATIENT"));
    }

    @Test
    void refusesSomeoneElsesAccount() {
        when(users.getUserById(anyLong())).thenThrow(mock(FeignException.Forbidden.class));
        assertThrows(ForbiddenException.class, () -> call("5", "PATIENT"));
    }

    @Test
    void refusesARoleMissingFromTheToken() {
        assertThrows(ForbiddenException.class, () -> call("4", "PHARMACIST", "PATIENT"));
        assertThrows(ForbiddenException.class, () -> call("4", "ADMIN", "PHARMACIEN"));
        assertThrows(ForbiddenException.class, () -> call("4", "AUTRE", "ADMIN"));
        assertTrue(call("4", "PHARMACIST", "PHARMACIEN"));
    }

    @Test
    void userServiceDownIsNotAccepted() {
        when(users.getUserById(anyLong())).thenThrow(mock(FeignException.ServiceUnavailable.class));
        assertThrows(ServiceUnavailableException.class, () -> call("4", "PATIENT"));
    }

    @Test
    void withoutHeadersTheConnectedUserIsUsed() {
        when(users.getCurrentUser()).thenReturn(Map.of("id", 4));
        for (var expected : Map.of("PATIENT", "PATIENT", "PHARMACIEN", "PHARMACIST", "ADMIN", "ADMIN").entrySet()) {
            MockHttpServletRequest request = new MockHttpServletRequest();
            request.setRemoteUser("sujet-1");
            request.addUserRole(expected.getKey());
            assertTrue(interceptor.preHandle(request, null, null));
            assertEquals(4L, request.getAttribute("userId"));
            assertEquals(expected.getValue(), request.getAttribute("userRole"));
        }
        verify(users, times(1)).getCurrentUser();
        assertThrows(ForbiddenException.class, () -> call("5", "PATIENT"));
    }

    @Test
    void userServiceDownWithoutHeaders() {
        when(users.getCurrentUser()).thenThrow(mock(FeignException.ServiceUnavailable.class));
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteUser("sujet-1");
        assertThrows(ServiceUnavailableException.class, () -> interceptor.preHandle(request, null, null));
    }
}
