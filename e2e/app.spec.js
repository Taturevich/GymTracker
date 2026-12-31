import { test, expect } from "@playwright/test";
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function log(page) {
  await button(page, "Log sets").click();
  await page
    .getByPlaceholder("Choose or type a new exercise")
    .fill("Goblet Squat");
  await page.getByLabel("weight 1").fill("22.5");
  await page.getByLabel("reps 1").fill("8");
  await button(page, "Add set").click();
  await page.getByLabel("reps 2").fill("7");
  await button(page, "Save sets").click();
  await expect(page.locator("h1")).toHaveText("Goblet Squat");
}
test("phone log persists, edits, changes units and deletes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await log(page);
  await page.reload();
  await button(page, "Volume").click();
  await expect(page.locator(".num")).toContainText("337.5");
  await page.locator(".history").first().click();
  await page.getByLabel("weight 2").fill("25");
  await button(page, "Save sets").click();
  await button(page, "Top weight").click();
  await expect(page.locator(".num")).toContainText("25");
  await page.locator(".unit").click();
  await expect(page.locator(".num")).toContainText("55.12");
  await page.locator(".history").first().click();
  await button(page, "Delete entry").click();
  await button(page, "Delete entry").click();
  await expect(page.locator("h1")).toHaveText("Track your first lift");
});
for (const width of [390, 1280])
  test("interactive demo " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#demo");
    await expect(page.locator("h1")).toHaveText("Bench Press");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "test-results/demo-" + width + ".png" });
    await expect(
      page.evaluate(() => document.documentElement.scrollWidth),
    ).resolves.toBe(width);
    await page.getByRole("slider").press("Home");
    await expect(page.locator(".num")).toContainText("55");
    await button(page, "1M").click();
    await button(page, "Est. 1RM").click();
    if (width < 900) await button(page, "Select exercise").click();
    await page.getByRole("button", { name: /Back Squat/ }).click();
    await expect(page.locator("h1")).toHaveText("Back Squat");
    await button(page, "My log →").click();
    await expect(page.locator("h1")).toHaveText("Track your first lift");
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
  await expect(page.locator("h1")).toHaveText("Goblet Squat");
  expect(await page.evaluate(() => window.ready && window.expanded)).toBe(true);
  await button(page, "Find exercise").click();
  const field = page.getByPlaceholder("Find exercise");
  await expect(field).toBeFocused();
  await field.fill("rdl");
  await page.getByRole("button", { name: "Romanian Deadlift" }).click();
  await expect(
    page.getByPlaceholder("Choose or type a new exercise"),
  ).toHaveValue("Romanian Deadlift");
  await page.evaluate(() => window.back());
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button(page, "Find exercise").click();
  await field.fill("squ gob");
  await field.press("Enter");
  await expect(field).toBeHidden();
  await button(page, "Log sets").click();
  await page.getByPlaceholder("Choose or type a new exercise").fill("pullup");
  await button(page, "Pull-up").click();
  await expect(
    page.getByPlaceholder("Choose or type a new exercise"),
  ).toHaveValue("Pull-up");
});
