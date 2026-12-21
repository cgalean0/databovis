package com.databovis.gbovi.users;

import java.util.Optional;

/**
 * Public users facade (spec 020, D-05). Area modules read staff and the vet in
 * charge through this contract only, never through {@code users.internal}.
 */
public interface UsersPort {

	Optional<UserSummary> find(String email);

	/** Email of the vet in charge of the area; empty for support areas. */
	Optional<String> vetInChargeOf(Area area);
}
