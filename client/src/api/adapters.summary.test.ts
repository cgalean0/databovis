import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { toTernero } from "./adapters.ts";
import type { CalfSummary } from "./calves.ts";

function summary(overrides: Partial<CalfSummary>): CalfSummary {
  return {
    id: "c1",
    senasaId: "0000000001",
    status: "EN_GUACHERA",
    caravana: "0001",
    sex: "H",
    weightKg: 40,
    birthDateTime: "2026-12-01T08:00:00",
    admittedAt: "2026-12-02T08:00:00",
    readyByPartero: true,
    colostrumGiven: false,
    exitedAt: null,
    ...overrides,
  };
}

describe("toTernero from a list summary (finding 023-01)", () => {
  it("keeps the colostrum and exit date the summary carries", () => {
    const active = toTernero(summary({ colostrumGiven: true }));
    assert.equal(active.calostrado, true);
    const exited = toTernero(summary({ id: "c2", status: "EGRESADO_TRANSICION", admittedAt: "2026-10-06T08:00:00", exitedAt: "2026-12-05T08:00:00" }));
    assert.equal(exited.fechaEgreso, "2026-12-05T08:00:00");
  });

});
