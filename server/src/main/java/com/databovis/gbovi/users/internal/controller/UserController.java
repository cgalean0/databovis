package com.databovis.gbovi.users.internal.controller;

import java.util.Arrays;
import java.util.List;
import java.util.Set;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.internal.service.UserDirectory;

/**
 * Read-only staff directory for the mock user switcher (spec 020, D-05).
 * There is no login yet: the client picks one of these users.
 */
@RestController
@RequestMapping("/api/v1")
public class UserController {

	private final UserDirectory directory;

	public UserController(UserDirectory directory) {
		this.directory = directory;
	}

	@GetMapping("/users")
	public List<UserResponse> users() {
		return directory.list().stream()
				.map(u -> new UserResponse(u.email(), u.name(), u.role(), u.areas()))
				.toList();
	}

	@GetMapping("/areas")
	public List<AreaResponse> areas() {
		return Arrays.stream(Area.values())
				.map(a -> new AreaResponse(a, a.label(), a.productive(), directory.vetInChargeOf(a).orElse(null)))
				.toList();
	}

	public record UserResponse(String email, String name, Role role, Set<Area> areas) {
	}

	public record AreaResponse(Area code, String label, boolean productive, String vetInCharge) {
	}
}
