import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EXIT_DESTINATIONS,
  daysInRecria,
  dailyGainLabel,
  formatIsoDate,
  parseWeight,
  validateWeighing,
  weightLabel,
} from "./rules.ts";

describe("dailyGainLabel", () => {
  it("formats with a decimal comma", () => {
    assert.equal(dailyGainLabel(1.5), "1,50 kg/día");
    assert.equal(dailyGainLabel(0.756), "0,76 kg/día");
    assert.equal(dailyGainLabel(-0.2), "-0,20 kg/día");
  });
  it("shows a dash when there is no previous weighing (AC-07)", () => {
    assert.equal(dailyGainLabel(null), "—");
  });
});

describe("weightLabel", () => {
  it("formats kilos with a decimal comma", () => {
    assert.equal(weightLabel(95), "95,0 kg");
    assert.equal(weightLabel(80.5), "80,5 kg");
    assert.equal(weightLabel(null), "—");
  });
});

describe("parseWeight", () => {
  it("accepts comma and point", () => {
    assert.equal(parseWeight("80,5"), 80.5);
    assert.equal(parseWeight(" 95.0 "), 95);
  });
  it("returns null for empty or non numeric text", () => {
    assert.equal(parseWeight(""), null);
    assert.equal(parseWeight("abc"), null);
  });
});

describe("formatIsoDate", () => {
  it("renders dd/mm/aaaa", () => {
    assert.equal(formatIsoDate("2026-12-05"), "05/12/2026");
  });
});

describe("daysInRecria", () => {
  it("counts whole days since admission", () => {
    assert.equal(daysInRecria("2026-12-10T08:00:00", new Date("2026-12-20T09:00:00")), 10);
    assert.equal(daysInRecria(null, new Date("2026-12-20T09:00:00")), null);
  });
});

describe("validateWeighing", () => {
  const today = "2026-12-20";
  const ok = { weightKg: "95", weighedOn: "2026-12-20" };

  it("accepts a valid weighing", () => {
    assert.deepEqual(validateWeighing(ok, { today, lastWeighedOn: "2026-12-10" }), {});
  });
  it("rejects weight <= 0 with the server message", () => {
    assert.equal(
      validateWeighing({ ...ok, weightKg: "0" }, { today, lastWeighedOn: null }).weightKg,
      "El peso debe ser mayor a 0.",
    );
    assert.equal(
      validateWeighing({ ...ok, weightKg: "-3" }, { today, lastWeighedOn: null }).weightKg,
      "El peso debe ser mayor a 0.",
    );
  });
  it("requires a weight", () => {
    assert.equal(
      validateWeighing({ ...ok, weightKg: "" }, { today, lastWeighedOn: null }).weightKg,
      "El peso es obligatorio.",
    );
  });
  it("allows one decimal at most", () => {
    assert.equal(
      validateWeighing({ ...ok, weightKg: "80,55" }, { today, lastWeighedOn: null }).weightKg,
      "El peso admite un decimal como máximo.",
    );
  });
  it("rejects a future date", () => {
    assert.equal(
      validateWeighing({ ...ok, weighedOn: "2026-12-21" }, { today, lastWeighedOn: null }).weighedOn,
      "La fecha del pesaje no puede ser futura.",
    );
  });
  it("requires a date after the last weighing", () => {
    assert.equal(
      validateWeighing(ok, { today, lastWeighedOn: "2026-12-20" }).weighedOn,
      "El pesaje debe ser posterior al último (20/12/2026).",
    );
    assert.equal(
      validateWeighing({ ...ok, weighedOn: "2026-12-09" }, { today, lastWeighedOn: "2026-12-10" }).weighedOn,
      "El pesaje debe ser posterior al último (10/12/2026).",
    );
  });
  it("requires a date", () => {
    assert.equal(
      validateWeighing({ ...ok, weighedOn: "" }, { today, lastWeighedOn: null }).weighedOn,
      "La fecha del pesaje es obligatoria.",
    );
  });
});

describe("EXIT_DESTINATIONS", () => {
  it("offers servicio and feedlot", () => {
    assert.deepEqual(EXIT_DESTINATIONS, [
      { value: "SERVICIO", label: "Servicio / vaquillona" },
      { value: "FEEDLOT", label: "Feedlot" },
    ]);
  });
});
