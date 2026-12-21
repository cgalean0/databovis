package com.databovis.gbovi.recria.internal;

import org.springframework.stereotype.Component;

import com.databovis.gbovi.recria.internal.RecriaExceptions.NotRecriaStaffException;
import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.UsersPort;

/**
 * Business authorization over the staff directory. Identity is still the body
 * field until login (feature 007), so these are business rules, not authentication.
 */
@Component
class RecriaAccess {

	private final UsersPort users;

	RecriaAccess(UsersPort users) {
		this.users = users;
	}

	/** R-12 (feature 020): the author works in recría. */
	void requireStaff(String email, String message) {
		boolean allowed = users.find(email).map(user -> user.areas().contains(Area.RECRIA)).orElse(false);
		if (!allowed) {
			throw new NotRecriaStaffException(message);
		}
	}

	/** R-10 (feature 021): the author is the vet of recría. */
	void requireVet(String email, String message) {
		boolean allowed = users.find(email)
				.map(user -> user.role() == Role.VETERINARIO && user.areas().contains(Area.RECRIA)).orElse(false);
		if (!allowed) {
			throw new NotRecriaStaffException(message);
		}
	}
}
