package com.databovis.gbovi.guachera.internal;

import org.springframework.stereotype.Component;

import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.NotGuacheraVetException;
import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.UsersPort;

/**
 * Business authorization over the staff directory. Identity is still the body
 * field until login (feature 007), so these are business rules, not authentication.
 */
@Component
class GuacheraAccess {

	private final UsersPort users;

	GuacheraAccess(UsersPort users) {
		this.users = users;
	}

	/** Spec 024: only the guachera vet manages pens. */
	void requireVet(String email) {
		boolean allowed = users.find(email)
				.map(user -> user.role() == Role.VETERINARIO && user.areas().contains(Area.GUACHERA)).orElse(false);
		if (!allowed) {
			throw new NotGuacheraVetException();
		}
	}
}
