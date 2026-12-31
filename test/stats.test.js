import { test } from "node:test";
import assert from "node:assert/strict";
import { metrics } from "../src/stats.js";
test("top load, total volume, reps, sets and Brzycki estimate", () => {
  assert.deepEqual(
    metrics([
      { kg: 90, reps: 7 },
      { kg: 95, reps: 1 },
    ]),
    { "Top weight": 95, Volume: 725, Reps: 8, Sets: 2, "Est. 1RM": 108 },
  );
  assert.equal(metrics([{ kg: 100, reps: 1 }])["Est. 1RM"], 100);
  assert.equal(
    metrics([
      { kg: 10, reps: 11 },
      { kg: 0, reps: 5 },
    ])["Est. 1RM"],
    null,
  );
});
