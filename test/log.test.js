import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
const sql = new DatabaseSync(":memory:");
sql.exec(
  "CREATE TABLE sessions (entry_key TEXT NOT NULL UNIQUE, owner INTEGER NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL)",
);
globalThis.testDB = {
  all: (q, p) => sql.prepare(q).all(p),
  run: (q, p) => ({ rowsAffected: sql.prepare(q).run(p).changes }),
};
registerHooks({
  resolve(name, ctx, next) {
    return name === "sdk"
      ? {
          shortCircuit: true,
          url: "data:text/javascript,export const db=globalThis.testDB,EndpointError=Error",
        }
      : next(name, ctx);
  },
});
const { default: log } = await import("../tgcloud/endpoints/log.js");
const call = (input, id = 1) => log(input, { initData: { user: { id } } });
const entry = {
  action: "save",
  revision: 0,
  id: crypto.randomUUID(),
  date: "2026-03-15",
  exercise: "Squat",
  sets: [{ kg: 90, reps: 5 }],
};
test("rejects invalid input and missing identity", async () => {
  for (const bad of [
    { date: "2026-02-31" },
    { sets: [] },
    { sets: [{ kg: -2, reps: 1 }] },
    { sets: [{ kg: 1, reps: 1.5 }] },
    { exercise: " " },
  ])
    await assert.rejects(call({ ...entry, ...bad }));
  await assert.rejects(log(entry, {}));
});
test("isolates users, edits and deletes with revision checks", async () => {
  await call(entry);
  await assert.rejects(call(entry));
  assert.deepEqual(await call({ action: "list", owner: 1 }, 2), []);
  await assert.rejects(call({ ...entry, action: "delete", revision: 1 }, 2));
  await call({ ...entry, revision: 1, exercise: "Press" });
  assert.equal((await call({ action: "list" }))[0].exercise, "Press");
  await assert.rejects(call({ ...entry, revision: 1 }));
  await call({ ...entry, action: "delete", revision: 2 });
  assert.deepEqual(await call({ action: "list" }), []);
});
test("pages without dropping entries", async () => {
  for (let i = 0; i < 51; i++)
    await call({ ...entry, id: crypto.randomUUID() }, 3);
  const page = await call({ action: "list" }, 3);
  assert.equal(page.length, 50);
  assert.equal(
    (await call({ action: "list", after: page.at(-1).id }, 3)).length,
    1,
  );
});
test("set units round-trip through SQLite and invalid units are rejected", async () => {
  const mixed = {
    ...entry,
    sets: [
      { kg: 50, reps: 8, unit: "kg" },
      { kg: 135 * 0.45359237, reps: 5, unit: "lb" },
    ],
  };
  await call(mixed, 9);
  assert.deepEqual((await call({ action: "list" }, 9))[0].sets, mixed.sets);
  await assert.rejects(
    call({ ...entry, sets: [{ kg: 50, reps: 1, unit: "oz" }] }, 10),
  );
});
