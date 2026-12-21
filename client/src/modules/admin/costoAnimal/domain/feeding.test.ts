import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { feedingSpans } from "./feeding.ts";
import { toMs } from "./timeline.ts";

const DAY = (n: number) => `2026-11-${String(n).padStart(2, "0")}T00:00:00`;
const AT = (n: number) => toMs(DAY(n));

describe("dieta de cada día en Recría (D-02, AC-04)", () => {
  it("sigue los cambios de corral y los cambios de dieta del corral", () => {
    const { spans, uncoveredMs } = feedingSpans(
      [{ at: DAY(1), penNumber: 1 }, { at: DAY(11), penNumber: 2 }],
      {
        1: [{ at: DAY(1), dietId: "a", kg: 4 }],
        2: [{ at: DAY(1), dietId: "b", kg: 6 }, { at: DAY(16), dietId: "c", kg: 7 }],
      },
      AT(1),
      AT(21),
    );
    assert.equal(uncoveredMs, 0);
    assert.deepEqual(spans, [
      { start: AT(1), end: AT(11), dietId: "a", kg: 4 },
      { start: AT(11), end: AT(16), dietId: "b", kg: 6 },
      { start: AT(16), end: AT(21), dietId: "c", kg: 7 },
    ]);
  });

  it("los días sin corral o con un corral sin dieta quedan sin cubrir", () => {
    const { spans, uncoveredMs } = feedingSpans(
      [{ at: DAY(3), penNumber: 1 }],
      { 1: [{ at: DAY(5), dietId: "a", kg: 4 }] },
      AT(1),
      AT(11),
    );
    assert.equal(uncoveredMs, AT(5) - AT(1));
    assert.deepEqual(spans, [{ start: AT(5), end: AT(11), dietId: "a", kg: 4 }]);
  });
});
