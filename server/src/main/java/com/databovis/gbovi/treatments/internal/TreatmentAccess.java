package com.databovis.gbovi.treatments.internal;

import org.springframework.stereotype.Component;

import com.databovis.gbovi.treatments.internal.TreatmentExceptions.NotAVetException;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.UsersPort;

/** Business authorization over the staff directory: any vet, any area, writes treatments (spec 024 S8). */
@Component
class TreatmentAccess {

	private final UsersPort users;

	TreatmentAccess(UsersPort users) {
		this.users = users;
	}

	void requireVet(String email) {
		boolean allowed = email != null && users.find(email.trim()).map(user -> user.role() == Role.VETERINARIO)
				.orElse(false);
		if (!allowed) {
			throw new NotAVetException();
		}
	}
}
