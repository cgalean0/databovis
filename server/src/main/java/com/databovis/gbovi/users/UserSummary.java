package com.databovis.gbovi.users;

import java.util.Set;

/** Public read model of a staff member and the areas assigned to them. */
public record UserSummary(String email, String name, Role role, Set<Area> areas) {
}
