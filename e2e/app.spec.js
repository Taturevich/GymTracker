import { test, expect } from "@playwright/test";
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function log(page) {
  await button(page, "Goblet Squat").click();
  await page.getByLabel("weight 1").fill("22.5");
  await page.getByLabel("reps 1").fill("8");
  await button(page, "Add set").click();
  await page.getByLabel("reps 2").fill("7");
  await button(page, "Save sets").click();
  await expect(page.locator("h1")).toHaveText("Goblet Squat");
}
test("mixed units convert and persist without changing the workout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/#demo");
  await expect(page.getByPlaceholder("Find exercise")).toBeFocused();
  await expect(page.getByText(/demo|sample|preview/i)).toHaveCount(0);
  await button(page, "Bench Press").click();
  await page.getByLabel("weight 1").fill("50");
  await page.getByLabel("reps 1").fill("8");
  await button(page, "Add set").click();
  const unit = page.getByLabel("Unit for set 2");
  await unit.selectOption("lb");
  await expect(page.getByLabel("weight 2")).toHaveValue("110.2311");
  await page.getByLabel("weight 2").fill("135");
  await page.getByLabel("reps 2").fill("5");
  await expect(page.getByText("≈ 61.23 kg")).toBeVisible();
  await page.screenshot({ path: "test-results/sets.png" });
  await button(page, "Save sets").click();
  await button(page, "Volume").click();
  await expect(page.locator(".num")).toContainText("706.17");
  await page.reload();
  await page.getByRole("button", { name: /Bench Press.*set/ }).click();
  await expect(page.locator(".history")).toContainText("135 lb");
  await page.locator(".history").click();
  await expect(unit).toHaveValue("lb");
  await unit.selectOption("kg");
  await unit.selectOption("lb");
  await expect(page.getByLabel("weight 2")).toHaveValue("135");
  await page.getByLabel("weight 2").fill("145");
  await button(page, "Save sets").click();
  await expect(page.locator(".history")).toContainText("145 lb");
  await page.locator(".history").click();
  await button(page, "Delete entry").click();
  await button(page, "Delete entry").click();
  await expect(page.getByPlaceholder("Find exercise")).toBeFocused();
});
test("settings persist and compare with labelled references", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByPlaceholder("Find exercise").waitFor();
  await page.screenshot({ path: "test-results/search.png" });
  await button(page, "Settings").click();
  await page.getByLabel("Body weight").fill("75");
  await page.getByLabel("Height (cm)").fill("180");
  await page.getByLabel("Age (years)").fill("30");
  await page.getByRole("combobox", { name: "Sex" }).selectOption("male");
  const settings = page.getByRole("dialog");
  await expect(settings).not.toContainText(
    /(?:mean|average) (?:height|weight|body mass)|median age|global comparison/i,
  );
  await expect(settings.getByText("1RM range · 1997")).toBeVisible();
  await expect(page.getByText("64.5–75 kg")).toBeVisible();
  await page.getByLabel("Height (cm)").fill("165");
  await expect(page.getByText("64.5–75 kg")).toBeVisible();
  await expect(page.getByText("122.3–134.3 kg")).toBeVisible();
  await page.screenshot({ path: "test-results/settings.png" });
  await page.getByText("Powerlifting medians").click();
  await expect(page.getByText("197.3 kg")).toBeVisible();
  await page.getByLabel("Age (years)").fill("60");
  await expect(page.getByText("1RM range · 1997")).toHaveCount(0);
  await page.getByLabel("Age (years)").fill("30");

  await button(page, "Save settings").click();
  await page.reload();
  await button(page, "Settings").click();
  await expect(page.getByLabel("Body weight")).toHaveValue("75");
  await page.getByRole("combobox", { name: "Sex" }).selectOption("female");
  await expect(page.getByText("39.8–45.8 kg")).toBeVisible();
  await page.getByLabel("Default unit").selectOption("lb");
  await expect(page.getByLabel("Body weight")).toHaveValue("165.347");
  await button(page, "Save settings").click();
  await button(page, "Bench Press").click();
  await expect(page.getByLabel("Unit for set 1")).toHaveValue("lb");
});
for (const width of [320, 1280])
  test("existing log and history at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.evaluate(() =>
      localStorage.setItem(
        "gym.log",
        JSON.stringify(
          [1, 2, 3].map((i) => ({
            date: "2025-01-0" + i,
            id: crypto.randomUUID(),
            exercise: "Bench Press",
            revision: 1,
            sets: [{ kg: 50 + i, reps: 5 }],
          })),
        ),
      ),
    );
    await page.reload();
    await page.getByRole("button", { name: /Bench Press.*set/ }).click();
    await button(page, "All").click();
    await page.getByRole("slider").press("Home");
    await expect(page.locator(".num")).toContainText("51");
    await expect(
      page.evaluate(() => document.documentElement.scrollWidth),
    ).resolves.toBe(width);
    await button(page, "Log sets").click();
    await expect(page.getByLabel("weight 1")).toHaveValue("53");
  });
test("hosted build requests verified Serverless storage without local fallback", async ({
  page,
}) => {
  await page.route("https://app123.tgcloud.ai/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    await route.fulfill({ response: await page.request.get(path) });
  });
  await page.route("https://telegram.org/js/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.calls=[];window.Telegram={WebApp:{ready(){},expand(){},initData:'test',Serverless:{call(name,data,done){window.calls.push([name,data.action]);done(null,data.action==='list'?[]:{revision:1})}}}}`,
    }),
  );
  await page.goto("https://app123.tgcloud.ai/");
  await log(page);
  expect(await page.evaluate(() => window.calls)).toEqual([
    ["log", "list"],
    ["log", "save"],
  ]);
  expect(await page.evaluate(() => localStorage.getItem("gym.log"))).toBeNull();
});
test("Telegram device preview handles Back, local persistence and fast search", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("https://taturevich.github.io/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    await route.fulfill({ response: await page.request.get(path) });
  });
  await page.route("https://telegram.org/js/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.Telegram={WebApp:{ready(){window.ready=true},expand(){window.expanded=true},initDataUnsafe:{user:{id:123}},isVersionAtLeast(){return true},BackButton:{show(){},hide(){},onClick(fn){window.back=fn},offClick(){window.back=null}}}}`,
    }),
  );
  await page.goto("https://taturevich.github.io/");
  await log(page);
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Goblet Squat/ }),
  ).toBeVisible();
  expect(await page.evaluate(() => window.ready && window.expanded)).toBe(true);

  const field = page.getByPlaceholder("Find exercise");
  await expect(field).toBeFocused();
  await field.fill("rdl");
  await page.getByRole("button", { name: "Romanian Deadlift" }).click();
  await expect(page.getByPlaceholder("Exercise name")).toHaveValue(
    "Romanian Deadlift",
  );
  await page.evaluate(() => window.back());
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await field.fill("squ gob");
  await field.press("Enter");
  await expect(field).toBeHidden();
  await button(page, "Log sets").click();
  await page.getByPlaceholder("Exercise name").fill("pullup");
  await button(page, "Pull-up").click();
  await expect(page.getByPlaceholder("Exercise name")).toHaveValue("Pull-up");
});

test("previous local history survives rollback without remote calls or duplicate sessions", async ({
  page,
}) => {
  await page.route("https://taturevich.github.io/**", async (route) =>
    route.fulfill({
      response: await page.request.get(new URL(route.request().url()).pathname),
    }),
  );
  await page.route("https://telegram.org/js/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'window.Telegram={WebApp:{ready(){},expand(){},initData:"signed",initDataUnsafe:{user:{id:42}},get CloudStorage(){throw Error("unexpected cloud access")}}}',
    }),
  );
  await page.goto("https://taturevich.github.io/");
  await page.getByRole("searchbox").waitFor();
  await page.evaluate(() => {
    localStorage.setItem(
      "gymtracker.preview.42",
      JSON.stringify([{ id: "removed", exercise: "Deadlift" }]),
    );
    localStorage.setItem(
      "gymtracker.v1.42",
      JSON.stringify({
        version: 1,
        records: {
          "e:kept": [
            2,
            1,
            [
              "2025-01-03",
              "Bench Press",
              [
                [75, 5],
                [60, 8, "lb"],
              ],
            ],
          ],
          "e:removed": [2, 1, null],
          unit: [1, 1, "lb"],
          kg: [1, 1, 70],
          "w:2025-01-03": [1, 1, 70],
        },
      }),
    );
  });
  await page.reload();
  await expect(page.getByRole("button", { name: /sync|backup/i })).toHaveCount(
    0,
  );
  await page.locator(".exercise").first().click();
  await expect(page.locator(".history")).toHaveCount(1);
  await expect(page.locator(".history")).toContainText("75 kg");
  await expect(page.locator(".history")).toContainText("lb");
  await button(page, "Settings").click();
  await expect(page.getByLabel("Default unit")).toHaveValue("lb");
  await expect(page.getByText("Weight history")).toBeVisible();
  await button(page, "Close settings").click();
  await page.locator(".history").click();
  await button(page, "Delete entry").click();
  await button(page, "Delete entry").click();
  await page.reload();
  await page.getByRole("searchbox").waitFor();
  expect(
    await page.evaluate(() => localStorage.getItem("gymtracker.preview.42")),
  ).toBe("[]");
});
