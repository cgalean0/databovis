package com.databovis.gbovi.animals.internal.enums;

/**
 * Pre-parto treatments the form allows (RF-02).
 *
 * <p>Closed set taken from the prototype form
 * ({@code PrePartoForm.tsx} / {@code PrePartoMedicacion}). Naming follows the
 * value the client already sends, brands included, so no mapping layer is
 * needed. Feature 013 replaces this by a reference to the pharmacy catalog;
 * that is a migration of this column, not a change of the response contract.
 */
public enum Drug {

	NIKETAMIDA,

	DEXA,

	METACAM,

	BISOLVON,

	ATB
}
