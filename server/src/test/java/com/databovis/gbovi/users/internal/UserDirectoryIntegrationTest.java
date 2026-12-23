package com.databovis.gbovi.users.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.UsersPort;
import com.databovis.gbovi.users.internal.service.InvalidAssignmentException;
import com.databovis.gbovi.users.internal.service.UserDirectory;

/**
 * Spec 020 (E1): areas, staff and the vet in charge, R-01..R-04 and AC-01..AC-03.
 * The directory is seeded on startup; each test rolls back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class UserDirectoryIntegrationTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private UserDirectory directory;

	@Autowired
	private UsersPort users;

	@Test
	void listsTheSeededUsersWithTheirAreas() throws Exception {
		mvc.perform(get("/api/v1/users"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(7)))
				.andExpect(jsonPath("$[?(@.email == 'partero@campo.com')].role").value("PARTERO"))
				.andExpect(jsonPath("$[?(@.email == 'partero@campo.com')].areas[0]").value("PREPARTO"))
				.andExpect(jsonPath("$[?(@.email == 'veterinario@campo.com')].areas[*]",
						containsInAnyOrder("GUACHERA")))
				.andExpect(jsonPath("$[?(@.email == 'vet.recria@campo.com')].areas[*]",
						containsInAnyOrder("RECRIA")))
				.andExpect(jsonPath("$[?(@.email == 'farmacia@campo.com')].areas[*]",
						containsInAnyOrder("FARMACIA")))
				.andExpect(jsonPath("$[?(@.email == 'admin@campo.com')].areas[*]",
						containsInAnyOrder("ADMINISTRACION")));
	}

	@Test
	void listsTheAreaCatalogWithTheVetInCharge() throws Exception {
		mvc.perform(get("/api/v1/areas"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(5)))
				.andExpect(jsonPath("$[0].code").value("PREPARTO"))
				.andExpect(jsonPath("$[0].label").value("Preparto"))
				.andExpect(jsonPath("$[0].productive").value(true))
				.andExpect(jsonPath("$[0].vetInCharge").value(nullValue()))
				.andExpect(jsonPath("$[1].code").value("GUACHERA"))
				.andExpect(jsonPath("$[1].vetInCharge").value("veterinario@campo.com"))
				.andExpect(jsonPath("$[2].code").value("RECRIA"))
				.andExpect(jsonPath("$[2].label").value("Recría"))
				.andExpect(jsonPath("$[2].vetInCharge").value("vet.recria@campo.com"))
				.andExpect(jsonPath("$[3].code").value("FARMACIA"))
				.andExpect(jsonPath("$[3].productive").value(false))
				.andExpect(jsonPath("$[3].vetInCharge").value(nullValue()))
				.andExpect(jsonPath("$[4].code").value("ADMINISTRACION"));
	}

	@Test
	void anOperatorBelongsToExactlyOneArea() {
		assertThatThrownBy(() -> directory.register("op@campo.com", "Op", Role.PEON_GUACHERA,
				Set.of(Area.GUACHERA, Area.RECRIA)))
				.isInstanceOf(InvalidAssignmentException.class)
				.hasMessage("Un operario pertenece a una sola área.");
	}

	@Test
	void anOperatorOnlyWorksInTheAreaOfItsRole() {
		assertThatThrownBy(() -> directory.register("op@campo.com", "Op", Role.OPERARIO_RECRIA,
				Set.of(Area.GUACHERA)))
				.isInstanceOf(InvalidAssignmentException.class)
				.hasMessage("El rol OPERARIO_RECRIA corresponde al área Recría.");
	}

	@Test
	void supportAreasHaveNoVetInCharge() {
		assertThatThrownBy(() -> directory.register("vet2@campo.com", "Vet", Role.VETERINARIO,
				Set.of(Area.FARMACIA)))
				.isInstanceOf(InvalidAssignmentException.class)
				.hasMessage("El área Farmacia no tiene veterinario a cargo.");
	}

	@Test
	void eachProductiveAreaHasOneVetInCharge() {
		assertThatThrownBy(() -> directory.register("vet2@campo.com", "Vet", Role.VETERINARIO,
				Set.of(Area.GUACHERA)))
				.isInstanceOf(InvalidAssignmentException.class)
				.hasMessage("El área Guachera ya tiene veterinario a cargo: veterinario@campo.com.");
	}

	@Test
	void aVetNeedsAtLeastOneArea() {
		assertThatThrownBy(() -> directory.register("vet2@campo.com", "Vet", Role.VETERINARIO, Set.of()))
				.isInstanceOf(InvalidAssignmentException.class)
				.hasMessage("Un veterinario debe estar a cargo de al menos un área productiva.");
	}

	@Test
	void theEmailIsUnique() {
		assertThatThrownBy(() -> directory.register("partero@campo.com", "Otro", Role.PARTERO,
				Set.of(Area.PREPARTO)))
				.isInstanceOf(InvalidAssignmentException.class)
				.hasMessage("Ya existe un usuario con el email partero@campo.com.");
	}

	@Test
	void thePortExposesUsersAndTheVetInCharge() {
		assertThat(users.find("veterinario@campo.com")).hasValueSatisfying(u -> {
			assertThat(u.role()).isEqualTo(Role.VETERINARIO);
			assertThat(u.areas()).containsExactly(Area.GUACHERA);
		});
		assertThat(users.vetInChargeOf(Area.RECRIA)).contains("vet.recria@campo.com");
		assertThat(users.vetInChargeOf(Area.FARMACIA)).isEmpty();
	}
}
