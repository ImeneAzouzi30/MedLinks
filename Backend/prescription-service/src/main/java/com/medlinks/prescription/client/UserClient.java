package com.medlinks.prescription.client;

import com.medlinks.prescription.config.FeignClientConfig;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.Map;

/** user_service n'ouvre un compte qu'à son titulaire (ou à l'administrateur). */
@FeignClient(name = "user", configuration = FeignClientConfig.class)
public interface UserClient {

    @GetMapping("/api/users/me")
    Map<String, Object> getCurrentUser();

    @GetMapping("/api/users/{id}")
    Map<String, Object> getUserById(@PathVariable("id") Long id);
}
