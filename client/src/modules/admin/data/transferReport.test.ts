import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Ternero } from "../../../types/ternero.ts";
import { transferReport } from "./transferReport.ts";
import { toTernero } from "../../../api/adapters.ts";
import type { CalfSummary } from "../../../api/calves.ts";

const now = new Date(2026, 11, 20, 10, 0);

function calf(partial: Partial<Ternero>): Ternero {
  return { id: Math.random().toString(36), calostrado: false, ...partial } as Ternero;
}

const ingresados = [
  calf({ fechaIngresoGuachera: "2026-12-02T08:00:00", calostrado: true }),
  calf({ fechaIngresoGuachera: "2026-12-10T08:00:00", calostrado: true }),
  calf({ fechaIngresoGuachera: "2026-11-25T08:00:00", calostrado: false }),
];
const egresados = [
  calf({ fechaIngresoGuachera: "2026-10-01T08:00:00", fechaEgreso: "2026-12-05T08:00:00" }),
  calf({ fechaIngresoGuachera: "2026-12-01T08:00:00", fechaEgreso: "2026-12-19T08:00:00" }),
  calf({ fechaIngresoGuachera: "2026-09-01T08:00:00", fechaEgreso: "2026-11-30T08:00:00" }),
];

describe("transferReport (spec 023 S1: only real figures)", () => {
  const report = transferReport(ingresados, egresados, now);

  it("counts the calves in guachera today", () => {
    assert.equal(report.inGuachera, 3);
  });

  it("counts admissions and exits of the current month only", () => {
    assert.equal(report.admittedThisMonth, 3);
    assert.equal(report.exitedThisMonth, 2);
  });

  it("averages the stay of the calves that left this month, in days", () => {
    // 65 days and 18 days → 41.5, rounded
    assert.equal(report.averageStayDays, 42);
  });

  it("splits this month's admissions by week of the month", () => {
    assert.deepEqual(report.admissionsByWeek, [2, 1, 0, 0, 0]);
  });

  it("reports colostrum of the calves in guachera", () => {
    assert.deepEqual(report.colostrum, { given: 2, notGiven: 1 });
  });

  it("names the month of the report from the date, not a fixed text", () => {
    assert.equal(report.monthLabel, "diciembre de 2026");
  });

  it("has no average stay when nobody left this month", () => {
    assert.equal(transferReport(ingresados, [], now).averageStayDays, null);
  });
});

describe("transferReport from list summaries (finding 023-01)", () => {
  const base: CalfSummary = {
    id: "c1",
    senasaId: "0000000001",
    status: "EN_GUACHERA",
    caravana: "0001",
    sex: "H",
    weightKg: 40,
    birthDateTime: "2026-12-01T08:00:00",
    admittedAt: "2026-12-02T08:00:00",
    readyByPartero: true,
    colostrumGiven: true,
    exitedAt: null,
  };

  it("matches the figures of the full details: 1 exit, 60 days, 1 of 1 calostrados", () => {
    const ingresados = [toTernero(base)];
    const egresados = [
      toTernero({ ...base, id: "c2", status: "EGRESADO_TRANSICION", admittedAt: "2026-10-06T08:00:00", exitedAt: "2026-12-05T08:00:00" }),
    ];
    const report = transferReport(ingresados, egresados, new Date(2026, 11, 21));
    assert.equal(report.exitedThisMonth, 1);
    assert.equal(report.averageStayDays, 60);
    assert.deepEqual(report.colostrum, { given: 1, notGiven: 0 });
  });
});
