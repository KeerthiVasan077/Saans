import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  adjustForCongestion,
  calculateCE,
  calculateLifeDaysRegained,
  roundCE,
  VENTILATION_MULTIPLIERS,
} from "./ceMath.ts";

describe("ceMath domain formulas", () => {
  it("computes 25-min bike ride at 187 ug/m3 as 0.52 CE", () => {
    const raw = calculateCE(187, 25, "bike");
    assert.equal(roundCE(raw, 2), 0.52);
  });

  it("computes 25-min car (AC recirculate) ride at 187 ug/m3 as 0.06 CE", () => {
    const raw = calculateCE(187, 25, "car");
    assert.equal(roundCE(raw, 2), 0.06);
  });

  it("uses exact ventilation multipliers", () => {
    assert.deepEqual(VENTILATION_MULTIPLIERS, {
      bike: 3.5,
      walk: 2.0,
      auto: 1.5,
      car: 0.4,
    });
  });

  it("matches 1 CE = 22 ug/m3 * 24 hr = 528 ug*hr/m3", () => {
    // At Vm = 2.0 (walk), 22 * 24 * 2.0 / 528 === 2.0
    const walkDay = calculateCE(22, 24 * 60, "walk");
    assert.equal(roundCE(walkDay, 4), 2.0);
  });

  it("applies +35% traffic penalty to congested segments", () => {
    assert.equal(roundCE(adjustForCongestion(100, 0), 2), 100);
    assert.equal(roundCE(adjustForCongestion(100, 0.5), 2), 117.5);
    assert.equal(roundCE(adjustForCongestion(100, 1), 2), 135);
    assert.equal(roundCE(adjustForCongestion(187, 1), 2), 252.45);
  });

  it("computes 100 CE avoided = 10 days of life regained", () => {
    assert.equal(calculateLifeDaysRegained(100), 10);
    assert.equal(calculateLifeDaysRegained(10), 1);
    assert.equal(calculateLifeDaysRegained(-5), 0);
  });

  it("handles zero duration and zero PM2.5 safely", () => {
    assert.equal(calculateCE(0, 25, "bike"), 0);
    assert.equal(calculateCE(187, 0, "bike"), 0);
  });
});
