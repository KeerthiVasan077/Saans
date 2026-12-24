import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  adjustForCongestion,
  calculateCE,
  calculateLifeDaysRegained,
  calculateLifeExpectancyMetrics,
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

  it("computes life expectancy projections and switch scenario boost", () => {
    const base = calculateLifeExpectancyMetrics({
      ceAvoided: 100,
      ceInhaled: 50,
      spanDays: 30,
      scenario: "none",
    });
    assert.equal(roundCE(base.daysCurrent, 2), 10);
    assert.equal(roundCE(base.progressToNextMonthPct, 2), 33.33);
    assert.ok(base.annualizedMonths > 4);
    assert.ok(base.tenYearYears > 3);

    const withN95 = calculateLifeExpectancyMetrics({
      ceAvoided: 100,
      ceInhaled: 50,
      spanDays: 30,
      scenario: "n95",
    });
    assert.equal(roundCE(withN95.totalCeAvoided, 2), 140);
    assert.equal(roundCE(withN95.daysCurrent, 2), 14);
    assert.ok(withN95.tenYearYears > base.tenYearYears);

    const withMetro = calculateLifeExpectancyMetrics({
      ceAvoided: 100,
      ceInhaled: 50,
      spanDays: 30,
      scenario: "metro",
    });
    assert.ok(withMetro.totalCeAvoided > withN95.totalCeAvoided);
  });
});
