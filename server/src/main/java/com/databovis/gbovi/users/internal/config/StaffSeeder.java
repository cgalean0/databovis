package com.databovis.gbovi.users.internal.config;

import java.util.Set;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.internal.repository.StaffMemberRepository;
import com.databovis.gbovi.users.internal.service.UserDirectory;

/**
 * Seeds the demo staff when the directory is empty (spec 020, D-05). Without
 * login the client lists these users in its switcher, so they exist in every
 * profile. It goes through {@link UserDirectory} so the seed obeys R-01..R-03.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class StaffSeeder implements ApplicationRunner {

	private final StaffMemberRepository repository;

	private final UserDirectory directory;

	public StaffSeeder(StaffMemberRepository repository, UserDirectory directory) {
		this.repository = repository;
		this.directory = directory;
	}

	@Override
	public void run(ApplicationArguments args) {
		if (repository.count() > 0) {
			return;
		}
		directory.register("partero@campo.com", "Ramón Sosa", Role.PARTERO, Set.of(Area.PREPARTO));
		directory.register("guachera@campo.com", "Julio Ferreyra", Role.PEON_GUACHERA, Set.of(Area.GUACHERA));
		directory.register("recria@campo.com", "Pedro Gómez", Role.OPERARIO_RECRIA, Set.of(Area.RECRIA));
		directory.register("veterinario@campo.com", "Dr. Marcos Villalba", Role.VETERINARIO,
				Set.of(Area.PREPARTO, Area.GUACHERA));
		directory.register("vet.recria@campo.com", "Dra. Ana Quiroga", Role.VETERINARIO, Set.of(Area.RECRIA));
		directory.register("admin@campo.com", "Santiago Peralta", Role.ADMIN, Set.of(Area.ADMINISTRACION));
		directory.register("farmacia@campo.com", "Laura Benítez", Role.ENCARGADO_FARMACIA, Set.of(Area.FARMACIA));
	}
}
