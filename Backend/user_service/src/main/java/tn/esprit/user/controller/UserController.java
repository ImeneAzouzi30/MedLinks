package tn.esprit.user.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import tn.esprit.user.dto.UserDto;
import tn.esprit.user.entity.Role;
import tn.esprit.user.mapper.UserMapper;
import tn.esprit.user.service.UserService;

import java.util.List;

@SecurityRequirement(name = "bearer")
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final UserMapper mapper;

    public UserController(UserService userService, UserMapper mapper) {
        this.userService = userService;
        this.mapper = mapper;
    }

    @SecurityRequirements
    @PostMapping
    public UserDto ajouterUser(@Valid @RequestBody UserDto dto) {
        return mapper.toDto(userService.ajouterUser(mapper.toEntity(dto)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public List<UserDto> getAllUsers() {
        return userService.getAllUsers().stream().map(mapper::toDto).toList();
    }

    @PreAuthorize("hasRole('ADMIN') or @securite.estMoi(#id, authentication)")
    @GetMapping("/{id}")
    public UserDto getUserById(@PathVariable Long id) {
        return mapper.toDto(userService.getUserById(id));
    }

    @PreAuthorize("hasRole('ADMIN') or @securite.estMoi(#dto.getId(), authentication)")
    @PutMapping
    public UserDto update(@Valid @RequestBody UserDto dto) {
        return mapper.toDto(userService.update(mapper.toEntity(dto)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}/role")
    public UserDto changerRole(@PathVariable Long id, @RequestParam Role role) {
        return mapper.toDto(userService.changerRole(id, role));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        userService.delete(id);
    }
}