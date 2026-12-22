import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  IMMUNITY_LEVELS,
  classifySerumBrix,
  colostrumQuality,
  hoursOfLife,
  immunityStatus,
  measurementWindow,
  summarizeImmunity,
} from "./immunity.ts";

describe("passive immunity by serum Brix (feature 027 S1)", () => {
  it("classifies the serum Brix in the four levels of the scale", () => {
    assert.equal(classifySerumBrix(9.4), "EXCELENTE");
    assert.equal(classifySerumBrix(12), "EXCELENTE");
    assert.equal(classifySerumBrix(9.3), "BUENA");
    assert.equal(classifySerumBrix(8.9), "BUENA");
    assert.equal(classifySerumBrix(8.8), "REGULAR");
    assert.equal(classifySerumBrix(8.1), "REGULAR");
    assert.equal(classifySerumBrix(8.0), "MALA");
    assert.equal(classifySerumBrix(8.09), "MALA");
    assert.equal(classifySerumBrix(0), "MALA");
  });

  it("labels the levels with their Brix range, best first", () => {
    assert.deepEqual(
      IMMUNITY_LEVELS.map((l) => `${l.label} ${l.range}`),
      ["Excelente ≥ 9.4 %", "Buena 8.9 – 9.3 %", "Regular 8.1 – 8.8 %", "Mala < 8.1 %"],
    );
  });

  it("measures the hours of life at the measurement and its 24-48 h window", () => {
    assert.equal(hoursOfLife("2026-12-14T06:00:00", "2026-12-15T08:30:00"), 26);
    assert.equal(measurementWindow(23), "TEMPRANO");
    assert.equal(measurementWindow(24), "EN_VENTANA");
    assert.equal(measurementWindow(48), "EN_VENTANA");
    assert.equal(measurementWindow(49), "TARDE");
  });

  it("rates the colostrum the partero recorded at birth (22 % Brix)", () => {
    assert.equal(colostrumQuality(22), "BUENO");
    assert.equal(colostrumQuality(21.9), "BAJO");
    assert.equal(colostrumQuality(null), null);
  });

  it("tells the vet which calves are due, waiting, measured or missed", () => {
    const birth = "2026-12-14T06:00:00";
    const at = (iso: string) => new Date(iso);
    assert.deepEqual(immunityStatus(birth, undefined, at("2026-12-14T20:00:00")), { kind: "ESPERAR" });
    assert.deepEqual(immunityStatus(birth, undefined, at("2026-12-15T10:00:00")), { kind: "A_MEDIR" });
    assert.deepEqual(immunityStatus(birth, undefined, at("2026-12-16T10:00:00")), { kind: "SIN_MEDICION" });
    assert.deepEqual(
      immunityStatus(birth, { serumBrix: 8.5, measuredAt: "2026-12-15T08:00:00" }, at("2026-12-20T10:00:00")),
      { kind: "MEDIDO", level: "REGULAR", hours: 26, window: "EN_VENTANA" },
    );
  });

  it("summarizes the herd: calves per level, missed measurements and the failure rate", () => {
    const now = new Date("2026-12-20T10:00:00");
    const calves = [
      { id: "a", birthDateTime: "2026-12-01T06:00:00" },
      { id: "b", birthDateTime: "2026-12-01T06:00:00" },
      { id: "c", birthDateTime: "2026-12-01T06:00:00" },
      { id: "d", birthDateTime: "2026-12-01T06:00:00" },
      { id: "e", birthDateTime: "2026-12-19T20:00:00" },
    ];
    const records = {
      a: { serumBrix: 9.8, measuredAt: "2026-12-02T08:00:00" },
      b: { serumBrix: 9.0, measuredAt: "2026-12-02T08:00:00" },
      c: { serumBrix: 7.5, measuredAt: "2026-12-02T08:00:00" },
    };
    const summary = summarizeImmunity(calves, records, now);
    assert.deepEqual(summary.byLevel, { EXCELENTE: 1, BUENA: 1, REGULAR: 0, MALA: 1 });
    assert.equal(summary.measured, 3);
    assert.equal(summary.missed, 1);
    assert.equal(summary.due, 0);
    assert.equal(summary.failurePercent, 33.3);
  });

  it("has no failure rate while nothing was measured", () => {
    const summary = summarizeImmunity([], {}, new Date("2026-12-20T10:00:00"));
    assert.equal(summary.measured, 0);
    assert.equal(summary.failurePercent, null);
  });
});
