package com.databovis.gbovi.alerts.internal;

import java.util.Optional;

import org.springframework.stereotype.Component;

import com.databovis.gbovi.alerts.internal.AlertExceptions.AlertForbiddenException;
import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.UsersPort;

/** Business authorization over the staff directory (identity is the body field until login). */
@Component
class AlertAccess {

	private final UsersPort users;

	AlertAccess(UsersPort users) {
		this.users = users;
	}

	/** R-01: the field worker's area (guachera peón or recría operario); 403 for anyone else. */
	Area requireFieldStaffArea(String email) {
		return users.find(email).flatMap(user -> {
			if (user.role() == Role.PEON_GUACHERA && user.areas().contains(Area.GUACHERA)) {
				return Optional.of(Area.GUACHERA);
			}
			if (user.role() == Role.OPERARIO_RECRIA && user.areas().contains(Area.RECRIA)) {
				return Optional.of(Area.RECRIA);
			}
			return Optional.<Area>empty();
		}).orElseThrow(() -> new AlertForbiddenException("Solo el personal de campo del área puede crear alertas."));
	}

	/** R-05: the vet in charge of the alert's area. */
	void requireVetOf(Area area, String email) {
		boolean allowed = users.find(email)
				.map(user -> user.role() == Role.VETERINARIO && user.areas().contains(area)).orElse(false);
		if (!allowed) {
			throw new AlertForbiddenException("Solo el veterinario a cargo del área puede atender la alerta.");
		}
	}
}
