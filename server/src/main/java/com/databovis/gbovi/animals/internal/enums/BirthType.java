package com.databovis.gbovi.animals.internal.enums;

/**
 * Birth type code defined by RF-01: {@code A0} means the birth happened
 * without assistance, and {@code Ax} means {@code x} operators assisted it.
 *
 * <p>Modeling the code as an enum makes Jackson reject any value outside
 * {@code A0}–{@code A9} before the service runs.
 */
public enum BirthType {

	A0,

	A1,

	A2,

	A3,

	A4,

	A5,

	A6,

	A7,

	A8,

	A9
}
