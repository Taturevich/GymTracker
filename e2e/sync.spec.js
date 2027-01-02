import { test, expect } from "@playwright/test";
const origin = "https://taturevich.github.io";
const status = (page, name = "Synced") =>
  page.getByRole("button", { name: "Sync and backup · " + name });
const records = (page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("gymtracker.v1.42")).records,
  );
const press = (p, name) => p.getByRole("button", { name, exact: true }).click();
async function device(browser, store, count = 0, host = origin) {
  const p = await browser.newPage({
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 320, height: 680 },
  });
  await p.route(host + "/**", async (route) =>
    route.fulfill({
      response: await p.request.get(new URL(route.request().url()).pathname),
    }),
  );
  await p.exposeFunction("kv", (action, keys, value) => {
    if (store.fail) throw Error();
    if (action === "keys") return Object.keys(store.data);
    if (action === "get") {
      store.reads += keys.length;
      return Object.fromEntries(keys.map((k) => [k, store.data[k]]));
    }
    if (action === "list")
      return Object.entries(store.sql ?? {})
        .filter(([k]) => k > keys)
        .sort()
        .slice(0, 8);
    if (action === "put") {
      store.sql ??= {};
      store.sql[keys] = value;
      return true;
    }
    if (Buffer.byteLength(value) > 4096) throw Error();
    if (store.drop) return true;
    store.data[keys] = value;
    return true;
  });
  await p.route("https://telegram.org/js/**", (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body: `
 const run=(cb,...args)=>kv(...args).then(v=>cb(null,v),()=>cb("failed"))
 window.Telegram={WebApp:{ready(){},expand(){},initData:"signed",initDataUnsafe:{user:{id:42}},isVersionAtLeast(){return true},
 CloudStorage:{getKeys(cb){run(cb,"keys")},getItems(keys,cb){run(cb,"get",keys)},setItem(k,v,cb){run(cb,"set",k,v)}},
 Serverless:{call(name,data,cb){run(cb,data.action,data.key??data.after,data.value)}}}}`,
    }),
  );
  await p.addInitScript((count) => {
    if (count && !localStorage.getItem("gymtracker.preview.42")) {
      localStorage.setItem(
        "gymtracker.preview.42",
        JSON.stringify(
          Array.from({ length: count }, (_, i) => ({
            id: crypto.randomUUID(),
            date: new Date(1700000000000 - i * 86400000)
              .toISOString()
              .slice(0, 10),
            exercise: "Bench Press",
            revision: 1,
            sets: [
              { kg: 45, reps: 10 },
              { kg: 55.5, reps: 6, unit: "lb" },
              { kg: 75, reps: 3 },
            ],
          })),
        ),
      );
      localStorage.setItem(
        "gymtracker.profile.42",
        JSON.stringify({
          height: 180,
          kg: 70,
          age: 30,
          sex: "male",
          history: { "2025-01-03": 70 },
        }),
      );
    }
  }, count);
  await p.goto(host + "/");
  return p;
}
async function refresh(p) {
  await p.evaluate(() => window.dispatchEvent(new Event("online")));
  await status(p).waitFor();
}
test("two devices, offline edits, deletion, JSON replay and hosted handoff", async ({
  browser,
}) => {
  const store = { data: {}, reads: 0 };
  const a = await device(browser, store, 1);
  await status(a).waitFor();
  const b = await device(browser, store);
  await status(b).waitFor();
  const original = await records(a);
  expect(await records(b)).toEqual(original);
  const id = Object.keys(original).find((k) => k.startsWith("e:"));
  expect(original[id][2][2]).toEqual([
    [45, 10],
    [55.5, 6, "lb"],
    [75, 3],
  ]);
  expect(original["w:2025-01-03"][2]).toBe(70);
  await status(a).click();
  await expect(a.getByText("Telegram sync", { exact: true })).toBeVisible();
  await expect(a.getByText("Sync now", { exact: true })).toBeVisible();
  const download = a.waitForEvent("download");
  await press(a, "Export JSON");
  const path = await (await download).path();
  await press(a, "Close backup");
  store.fail = true;
  await b.locator(".exercise").first().click();
  await b.locator(".history").click();
  await b.getByLabel("reps 2").fill("9");
  await press(b, "Save sets");
  await status(b, "Sync pending").waitFor();
  store.fail = false;
  await press(a, "Deadlift");
  await a.getByLabel("weight 1").fill("80");
  await a.getByLabel("reps 1").fill("4");
  await press(a, "Save sets");
  await status(a).waitFor();
  await refresh(b);
  await refresh(a);
  expect(await records(a)).toEqual(await records(b));
  expect((await records(a))[id][2][2][1]).toEqual([55.5, 9, "lb"]);
  await b.locator(".history").click();
  await press(b, "Delete entry");
  await press(b, "Delete entry");
  await status(b).waitFor();
  await refresh(a);
  await status(a).click();
  const file = a.locator("input[type=file]");
  for (let i = 0; i < 2; i++) {
    await file.setInputFiles(path);
    await a.getByText("Backup merged").waitFor();
    await status(a).waitFor();
  }
  expect((await records(a))[id][2]).toBeNull();
  expect(await records(a)).toEqual(await records(b));
  const c = await device(browser, store, 0, "https://app123.tgcloud.ai");
  await status(c).waitFor();
  expect(await records(c)).toEqual(await records(b));
  expect(Object.keys(store.sql)).toHaveLength(1);
  store.data = {};
  const d = await device(browser, store, 0, "https://app123.tgcloud.ai");
  await status(d).waitFor();
  expect(await records(d)).toEqual(await records(c));
});
test("5000 sessions, 15000 sets, bounded reads and quota recovery", async ({
  browser,
}) => {
  const store = {
    data: Object.fromEntries(
      Array.from({ length: 1024 }, (_, i) => ["other" + i, "x"]),
    ),
    reads: 0,
  };
  const a = await device(browser, store, 5000);
  await status(a, "Cloud full").waitFor();
  expect(Object.keys(await records(a))).toHaveLength(5005);
  store.data = {};
  await refresh(a);
  const values = Object.values(store.data);
  console.log(
    values.length,
    "keys",
    Math.max(...values.map((s) => Buffer.byteLength(s))),
    "max bytes",
  );
  expect(values.length).toBeLessThan(200);
  const b = await device(browser, store);
  await status(b).waitFor();
  expect(await records(b)).toEqual(await records(a));
  store.reads = 0;
  await refresh(b);
  expect(store.reads).toBe(1);
  expect(Object.keys(store.data)).toHaveLength(values.length);
});
test("fresh browser restores full backup twice and rejects corrupt data", async ({
  page,
}) => {
  await page.goto("/");
  await status(page, "Device only").click();
  await expect(page.getByText("Open the Mini App in Telegram")).toBeVisible();
  const file = page.locator("input[type=file]");
  await expect(file).toBeHidden();
  const send = (json) =>
    file.setInputFiles({
      name: "log.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(json)),
    });
  const data = {
    version: 1,
    records: {
      "e:abc": [
        2,
        1,
        [
          "2025-01-01",
          "Bench Press",
          [
            [75, 2],
            [60, 8, "lb"],
          ],
        ],
      ],
    },
  };
  await send(data);
  await page.getByText("Backup merged").waitFor();
  await send(data);
  await send({ version: 1, records: { "e:broken": [1, 1, {}] } });
  await page.getByText("Import failed").waitFor();
  await page.reload();
  await page.locator(".exercise").first().click();
  await expect(page.locator(".history")).toHaveCount(1);
  await expect(page.locator(".history")).toContainText("lb");
});

test("unconfirmed writes stay pending, concurrent first uploads merge by ID", async ({
  browser,
}) => {
  const store = { data: {}, reads: 0, drop: true };
  const [a, b] = await Promise.all([
    device(browser, store, 1),
    device(browser, store, 1),
  ]);
  await Promise.all([a, b].map((p) => status(p, "Sync pending").waitFor()));
  store.drop = false;
  await Promise.all([refresh(a), refresh(b)]);
  await Promise.all([refresh(a), refresh(b)]);
  expect(await records(a)).toEqual(await records(b));
  expect(
    Object.keys(await records(a)).filter((k) => k.startsWith("e:")),
  ).toHaveLength(2);
  expect(Object.keys(store.data)).toHaveLength(2);
});
