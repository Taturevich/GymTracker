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
const key = "gt1_" + "a".repeat(32) + "_";
const value = JSON.stringify({
  "e:abc": [
    1,
    0,
    [
      "2026-03-15",
      "Squat",
      [
        [90, 5],
        [65, 3, "lb"],
      ],
    ],
  ],
});
const page = { action: "put", key: key + 0, value };
test("invalid pages and missing identity", async () => {
  for (const invalid of [
    { key: "../" },
    { value: "x".repeat(4097) },
    { value: "{}" },
    { value: '{"x":true}' },
    { action: "delete" },
  ])
    await assert.rejects(call({ ...page, ...invalid }));
  await assert.rejects(log(page, {}));
});
test("user isolation, paginated reads and idempotent writes", async () => {
  for (let i = 0; i < 9; i++) await call({ ...page, key: key + i });
  await call(page);
  const first = await call({ action: "list" });
  assert.equal(first.length, 8);
  assert.deepEqual(first[0], [key + 0, value]);
  assert.deepEqual(await call({ action: "list", after: first.at(-1)[0] }), [
    [key + 8, value],
  ]);
  assert.deepEqual(await call({ action: "list", owner: 1 }, 2), []);
  const removed = JSON.stringify({ "e:abc": [2, 1, null] });
  await call({ ...page, value: removed }, 2);
  assert.equal((await call({ action: "list" }, 2))[0][1], removed);
  assert.equal((await call({ action: "list" }))[0][1], value);
});
