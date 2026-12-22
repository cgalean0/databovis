import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { CalfResponse } from "../../../api/calves.ts";
import { EMPTY_FORM, buildRequest, recordedDrugs, toUpdateRequest, valuesFromCalf } from "./calfForm.ts";

const calf = {
  id: "c1",
  senasaId: "0000000001",
  caravana: "1234567890",
  birthDateTime: "2026-12-20T06:30:00",
  birthType: "A1",
  sex: "H",
  weightKg: 38,
  motherCow: "0000000147",
  colostrumGiven: true,
  colostrumTime: "07:00:00",
  colostrumBrix: 22.5,
  colostrumDonorCow: "0000000222",
  generalState: "DEPRIMIDO",
  mucousColor: "PALIDO",
  suctionReflex: "DEBIL",
  stands: false,
  breathingDifficulty: true,
  weakness: false,
  malformations: false,
  dystocicBirth: true,
  notes: "En observación",
  treatments: [{ drug: "ATB", dose: "5 ml", appliedAt: "06:00:00" }],
} as unknown as CalfResponse;

describe("partero calf form (feature 025)", () => {
  it("fills the form with the recorded calf", () => {
    const v = valuesFromCalf(calf);
    assert.equal(v.fechaNacimiento, "2026-12-20");
    assert.equal(v.horaParto, "06:30");
    assert.equal(v.sex, "H");
    assert.equal(v.weightKg, "38");
    assert.equal(v.calostrado, "si");
    assert.equal(v.horaCalostrado, "07:00");
    assert.equal(v.colostrumBrix, "22.5");
    assert.equal(v.colostrumDonorCow, "0000000222");
    assert.equal(v.estadoGeneral, "DEPRIMIDO");
    assert.equal(v.stands, false);
    assert.equal(v.dystocicBirth, true);
    assert.equal(v.atb, true);
    assert.equal(v.atbDosis, "5 ml");
    assert.equal(v.atbHora, "06:00");
    assert.equal(v.dexa, false);
  });

  it("lists the drugs already given, which the edit cannot change", () => {
    assert.deepEqual([...recordedDrugs(calf)], ["ATB"]);
  });

  it("sends the whole record and only the treatments added in the edit", () => {
    const values = { ...valuesFromCalf(calf), weightKg: "41.5", dexa: true, dexaDosis: " 2 ml ", dexaHora: "09:30" };
    const request = toUpdateRequest(values, calf, "partero@campo.com");
    assert.equal(request.weightKg, 41.5);
    assert.equal(request.caravana, "1234567890");
    assert.equal(request.birthDateTime, "2026-12-20T06:30:00");
    assert.equal(request.performedBy, "partero@campo.com");
    assert.deepEqual(request.newTreatments, [{ drug: "DEXA", dose: "2 ml", appliedAt: "09:30:00" }]);
    assert.equal("treatments" in request, false);
  });

  it("keeps the notes, which the form does not show", () => {
    const request = toUpdateRequest(valuesFromCalf(calf), calf, "partero@campo.com");
    assert.equal(request.notes, "En observación");
    assert.deepEqual(request.newTreatments, []);
  });

  it("still registers a new calf with every checked treatment", () => {
    const values = {
      ...EMPTY_FORM,
      fechaNacimiento: "2026-12-21",
      horaParto: "05:10",
      senasaId: "0000000009",
      motherCow: "0000000147",
      atb: true,
      atbDosis: "5 ml",
      atbHora: "06:00",
    };
    const request = buildRequest(values);
    assert.equal(request.birthDateTime, "2026-12-21T05:10:00");
    assert.deepEqual(request.treatments, [{ drug: "ATB", dose: "5 ml", appliedAt: "06:00:00" }]);
  });

  it("sends the colostrum donor cow when the calf was given colostrum", () => {
    const values = { ...valuesFromCalf(calf), colostrumDonorCow: " 0000000333 " };
    assert.equal(buildRequest(values).colostrumDonorCow, "0000000333");
  });

  it("omits the colostrum donor cow when it is empty or the calf got no colostrum", () => {
    assert.equal("colostrumDonorCow" in buildRequest({ ...valuesFromCalf(calf), colostrumDonorCow: "" }), false);
    const noColostrum = { ...valuesFromCalf(calf), calostrado: "no" as const };
    assert.equal("colostrumDonorCow" in buildRequest(noColostrum), false);
  });

  it("leaves the donor empty for a calf recorded without one", () => {
    assert.equal(valuesFromCalf({ ...calf, colostrumDonorCow: null }).colostrumDonorCow, "");
  });
});
