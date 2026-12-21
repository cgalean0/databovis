import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  countToday,
  doseLabel,
  groupByCalf,
  itemSubtitle,
  itemTitle,
  sortToday,
  type TodayDose,
  previewItem,
  PREVIEW_VISIBLE,
  onlyCalves,
} from "./today.ts";

function dose(over: Partial<TodayDose>): TodayDose {
  return {
    doseId: "d1",
    treatmentId: "t1",
    calfId: "c1",
    caravana: "0000005567",
    senasaId: "0000000001",
    pathology: "Diarrea",
    reason: "Diarrea aguda",
    drug: "Amoxicilina",
    dose: "5 ml",
    route: "IM",
    number: 2,
    total: 3,
    dueAt: "2026-12-20T08:00:00Z",
    overdue: false,
    ...over,
  };
}

describe("today treatments (spec 024 S8)", () => {
  it("labels the dose number with its total", () => {
    assert.equal(doseLabel(1, 3), "1ª dosis de 3");
    assert.equal(doseLabel(2, 3), "2ª dosis de 3");
    assert.equal(doseLabel(1, 1), "Dosis única");
  });

  it("titles the item by the calf's caravana, falling back to the senasa id", () => {
    assert.equal(itemTitle(dose({})), "Ternero 5567 · 2ª dosis de 3");
    assert.equal(itemTitle(dose({ caravana: null, senasaId: "0000009876", number: 1, total: 1 })), "Ternero 9876 · Dosis única");
  });

  it("subtitles with pathology or reason, drug, dose and route", () => {
    assert.equal(itemSubtitle(dose({})), "Diarrea · Amoxicilina 5 ml · IM");
    assert.equal(itemSubtitle(dose({ pathology: null })), "Diarrea aguda · Amoxicilina 5 ml · IM");
  });

  it("counts pending and overdue doses", () => {
    const items = [dose({ doseId: "a", overdue: true }), dose({ doseId: "b" }), dose({ doseId: "c" })];
    assert.deepEqual(countToday(items), { pending: 3, overdue: 1 });
    assert.deepEqual(countToday([]), { pending: 0, overdue: 0 });
  });

  it("sorts overdue first, then by due time, without mutating the input", () => {
    const items = [
      dose({ doseId: "late", dueAt: "2026-12-20T20:00:00Z" }),
      dose({ doseId: "early", dueAt: "2026-12-20T06:00:00Z" }),
      dose({ doseId: "over", overdue: true, dueAt: "2026-12-19T18:00:00Z" }),
    ];
    assert.deepEqual(sortToday(items).map((d) => d.doseId), ["over", "early", "late"]);
    assert.equal(items[0].doseId, "late");
  });

  it("groups doses by calf keeping the sorted order of calves and doses", () => {
    const items = [
      dose({ doseId: "a", calfId: "c1", dueAt: "2026-12-20T10:00:00Z" }),
      dose({ doseId: "b", calfId: "c2", dueAt: "2026-12-20T07:00:00Z", caravana: "0000001111" }),
      dose({ doseId: "c", calfId: "c1", dueAt: "2026-12-20T07:30:00Z" }),
    ];
    const groups = groupByCalf(items);
    assert.deepEqual(groups.map((g) => g.calfId), ["c2", "c1"]);
    assert.deepEqual(groups[1].doses.map((d) => d.doseId), ["c", "a"]);
    assert.equal(groups[1].label, "Ternero 5567");
  });
});

describe("previewItem (feature 026 S4)", () => {
  const dose: TodayDose = {
    doseId: "d1", treatmentId: "t1", calfId: "c1", caravana: "0000000011", senasaId: "0000000099",
    pathology: "Neumonía", reason: "Tos", drug: "Florfenicol", dose: "2 ml", route: "IM",
    number: 2, total: 3, dueAt: "2026-12-21T09:00:00", overdue: false,
  };

  it("shows the animal number without «Ternero», the dose, and the rest as before", () => {
    const item = previewItem(dose);
    assert.equal(item.number, "0011");
    assert.equal(item.dose, "2ª dosis de 3");
    assert.equal(item.detail, itemSubtitle(dose));
    assert.ok(!`${item.number} ${item.dose} ${item.detail}`.includes("Ternero"));
  });

  it("previews two items; the rest scroll inside the card", () => {
    assert.equal(PREVIEW_VISIBLE, 2);
  });
});

describe("onlyCalves (feature 026 S1)", () => {
  const a = dose({ doseId: "a", calfId: "c1" });
  const b = dose({ doseId: "b", calfId: "c2" });

  it("keeps only the doses of the zone's calves", () => {
    assert.deepEqual(onlyCalves([a, b], ["c2"]).map((d) => d.doseId), ["b"]);
  });

  it("without a filter keeps every dose", () => {
    assert.deepEqual(onlyCalves([a, b], undefined).map((d) => d.doseId), ["a", "b"]);
  });
});
