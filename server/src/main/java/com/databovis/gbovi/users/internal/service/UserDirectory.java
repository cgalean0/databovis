package com.databovis.gbovi.users.internal.service;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.UserSummary;
import com.databovis.gbovi.users.UsersPort;
import com.databovis.gbovi.users.internal.model.StaffMember;
import com.databovis.gbovi.users.internal.repository.StaffMemberRepository;

/**
 * Staff directory and the assignment rules of spec 020:
 * <ul>
 * <li>R-01 an operator belongs to exactly one area, the one of its role;</li>
 * <li>R-02 a vet is in charge of one or more productive areas, and each
 * productive area has a single vet in charge;</li>
 * <li>R-03 support areas have no vet in charge.</li>
 * </ul>
 */
@Service
@Transactional(readOnly = true)
public class UserDirectory implements UsersPort {

	private final StaffMemberRepository repository;

	public UserDirectory(StaffMemberRepository repository) {
		this.repository = repository;
	}

	@Transactional
	public UserSummary register(String email, String name, Role role, Set<Area> areas) {
		if (repository.existsByEmail(email)) {
			throw new InvalidAssignmentException("Ya existe un usuario con el email " + email + ".");
		}
		if (role == Role.VETERINARIO) {
			checkVetAreas(areas);
		} else {
			checkOperatorArea(role, areas);
		}
		return toSummary(repository.save(new StaffMember(email, name, role, areas)));
	}

	public List<UserSummary> list() {
		return repository.findAllByOrderByEmailAsc().stream().map(UserDirectory::toSummary).toList();
	}

	@Override
	public Optional<UserSummary> find(String email) {
		return repository.findByEmail(email).map(UserDirectory::toSummary);
	}

	@Override
	public Optional<String> vetInChargeOf(Area area) {
		return repository.findByRoleAndArea(Role.VETERINARIO, area).stream()
				.map(StaffMember::getEmail)
				.findFirst();
	}

	private void checkVetAreas(Set<Area> areas) {
		if (areas.isEmpty()) {
			throw new InvalidAssignmentException("Un veterinario debe estar a cargo de al menos un área productiva.");
		}
		areas.stream().sorted().forEach(area -> {
			if (!area.productive()) {
				throw new InvalidAssignmentException("El área " + area.label() + " no tiene veterinario a cargo.");
			}
			vetInChargeOf(area).ifPresent(current -> {
				throw new InvalidAssignmentException(
						"El área " + area.label() + " ya tiene veterinario a cargo: " + current + ".");
			});
		});
	}

	private static void checkOperatorArea(Role role, Set<Area> areas) {
		if (areas.size() != 1) {
			throw new InvalidAssignmentException("Un operario pertenece a una sola área.");
		}
		Area home = role.homeArea().orElseThrow();
		if (!areas.contains(home)) {
			throw new InvalidAssignmentException(
					"El rol " + role.name() + " corresponde al área " + home.label() + ".");
		}
	}

	private static UserSummary toSummary(StaffMember member) {
		return new UserSummary(member.getEmail(), member.getName(), member.getRole(), Set.copyOf(member.getAreas()));
	}
}
