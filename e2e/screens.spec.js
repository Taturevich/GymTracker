import { test, expect } from "@playwright/test";
const btn = (page, name) => page.getByRole("button", { name, exact: true });
async function inspect(page, name) {
  const failures = await page.evaluate(() => {
    const errors = [];
    const dialog = document.querySelector("dialog[open]");
    const root = dialog || document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1)
      errors.push("horizontal overflow");
    for (const el of root.querySelectorAll("button,input,select,a,summary")) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      if (r.right > innerWidth + 1 || r.left < -1)
        errors.push(el.outerHTML.slice(0, 100));
      if (el.matches("button") && !el.textContent.trim() && !el.ariaLabel)
        errors.push("Unnamed button");
    }
    return errors;
  });
  expect(failures, name).toEqual([]);
  if (name) await page.screenshot({ path: "test-results/" + name + ".png" });
}
for (const width of [320, 390, 1280])
  test("screen review " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 844 });
    await page.goto("/");
    const search = page.getByRole("searchbox");
    await search.waitFor();
    await page.evaluate(() => {
      localStorage.setItem(
        "gymtracker.profile.browser",
        JSON.stringify({
          height: 180,
          kg: 75,
          sex: "male",
          age: 30,
          history: { "2025-03-19": 70, "2025-05-01": 75 },
        }),
      );
      localStorage.setItem(
        "gym.log",
        JSON.stringify(
          Array.from({ length: 8 }, (_, i) => ({
            id: crypto.randomUUID(),
            date: new Date(Date.now() - i * 86400000 * 5)
              .toISOString()
              .slice(0, 10),
            exercise: "Bench Press",
            revision: 1,
            sets: [
              { kg: 85 - i * 2.5, reps: 5 },
              { kg: 80 - i * 2.5, reps: 8 },
            ],
          })),
        ),
      );
    });
    await page.reload();
    await expect(search).toBeFocused();
    await inspect(page, "home" + width);
    await search.fill("Split stance row");
    await inspect(page, "custom" + width);
    await page.locator(".custom").click();
    await inspect(page, "create" + width);
    await btn(page, "Close").click();
    await search.fill("bp");
    await page.locator(".exercise").first().click();
    await inspect(page, "chart" + width);
    await expect(page.locator(".comparison")).toContainText("64.5–75 kg");
    await expect(page.locator(".comparison .yours")).toContainText("99.3 kg");
    await page.locator(".comparison").scrollIntoViewIfNeeded();
    await inspect(page, "compare" + width);

    for (const name of ["Volume", "Reps", "Sets", "Est. 1RM", "Top weight"]) {
      await btn(page, name).click();
      await expect(page.getByRole("slider")).toBeVisible();
      await inspect(page, null);
    }
    for (const name of ["1M", "3M", "1Y", "All"]) await btn(page, name).click();
    await page.getByRole("slider").press("Home");
    await btn(page, "Chart details").click();
    await expect(page.getByRole("tooltip")).toContainText("Heaviest");
    await inspect(page, "tip" + width);
    const tip = await page.getByRole("tooltip").boundingBox();
    const number = await page.locator(".num").boundingBox();
    expect(tip.y).toBeGreaterThanOrEqual(number.y + number.height);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await btn(page, "More").click();
    await expect(page.locator(".history")).toHaveCount(8);
    await btn(page, "Log sets").click();
    await btn(page, "Copy previous sets").click();
    await btn(page, "Remove set 2").click();
    await btn(page, "Close").click();
    await page.locator(".history").first().click();
    await btn(page, "Delete entry").click();
    await inspect(page, "edit" + width);
    await btn(page, "Close").click();
    await btn(page, "Settings").click();
    await page.getByText("Weight history").click();
    await inspect(page, "profile" + width);
    await btn(page.getByRole("dialog"), "Strength comparison").click();
    await expect(page.getByRole("tooltip")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeVisible();
    await btn(page, "Clear history").click();
    await btn(page, "Close settings").click();
    await btn(page, "Settings").click();
    await expect(page.getByText("Weight history")).toBeVisible();
  });
test("hover, keyboard and touch tooltips", async ({ browser }) => {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:4173",
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  await page.goto("/");
  const gear = btn(page, "Settings"),
    tip = page.getByRole("tooltip");
  await gear.hover();
  await expect(tip).toHaveText("Settings");
  await page.mouse.move(1, 1);
  await expect(tip).toHaveCount(0);
  await page.getByRole("searchbox").focus();
  await page.keyboard.press("Shift+Tab");
  await expect(tip).toHaveText("Settings");
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
  const cdp = await page.context().newCDPSession(page);
  const r = await gear.boundingBox();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: r.x + 10, y: r.y + 10 }],
  });
  await expect(tip).toBeVisible();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await gear.tap();
  await btn(page, "Storage").tap();
  await expect(tip).toContainText("device");
  await page.close();
});
test("empty chart and unavailable storage", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "gym.log",
      JSON.stringify([
        {
          id: crypto.randomUUID(),
          date: "2020-05-20",
          exercise: "Pull-up",
          revision: 1,
          sets: [{ kg: 0, reps: 1 }],
        },
      ]),
    ),
  );
  await page.reload();
  await page.locator(".exercise").first().click();
  await expect(page.getByText("No sets in this period")).toBeVisible();
  await btn(page, "All").click();
  await btn(page, "Est. 1RM").click();
  await expect(page.getByText(/No weighted sets/)).toBeVisible();
  await page.evaluate(() => localStorage.setItem("gym.log", "broken"));
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(
    "Cannot read saved workouts.",
  );
  await page.evaluate(() => localStorage.removeItem("gym.log"));
  await btn(page, "Reload").click();
  await expect(page.getByRole("searchbox")).toBeVisible();
});
