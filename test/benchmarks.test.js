import { test } from "node:test";
import assert from "node:assert/strict";
import { benchmarks } from "../src/benchmarks.js";
const profile = { age: 30, kg: 75, sex: "male" };
test("fitness ranges are body-weight ratios for the matching sex and decade", () => {
  const b = benchmarks(profile);
  assert.deepEqual(b.ranges[0], { name: "Bench Press", low: 64.5, high: 75 });
  assert.equal(b.ranges[1].low, 75 * 1.63);
  assert.equal(
    benchmarks({ ...profile, sex: "female" }).ranges[0].low,
    75 * 0.53,
  );
  assert.deepEqual(benchmarks({ ...profile, height: 201 }), b);
  assert.equal(benchmarks({ ...profile, age: 29 }).ranges[0].low, 75 * 0.97);
  assert.equal(benchmarks({ ...profile, age: 40 }).ranges[0].low, 75 * 0.78);
  assert.equal(benchmarks({ ...profile, age: 59 }).ranges[0].low, 75 * 0.7);
});
test("no extrapolated fitness ranges", () => {
  for (const delta of [
    { kg: 0 },
    { sex: "" },
    { age: 17 },
    { age: 29.5 },
    { kg: NaN },
  ])
    assert.equal(benchmarks({ ...profile, ...delta }), null);
  for (const age of [19, 60, 80])
    assert.equal(benchmarks({ ...profile, age }).ranges.length, 0);
});
test("competition results stay separate and follow competition age bands", () => {
  for (const [age, ratio] of [
    [18, 2.63],
    [35, 2.63],
    [36, 2.34],
    [59, 2.34],
    [60, 2.02],
    [79, 2.02],
    [80, 1.5],
  ])
    assert.equal(benchmarks({ ...profile, age }).medians[2].kg, ratio * 75);
});
