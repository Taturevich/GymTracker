import { test, expect } from "@playwright/test";
const btn = (page, name) => page.getByRole("button", { name, exact: true });
for (const width of [320, 390, 1280])
  test("Charts at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await btn(page, "Charts").click();
    await expect(page.getByText("No exercises logged")).toBeVisible();
    await page.getByText("Find exercise").click();
    await expect(page.getByRole("searchbox")).toBeFocused();
    await page.evaluate(() => {
      const logs = [];
      const trends = {
        "Bench Press": [60, 65, 62.5, 65, 70, 72.5, 70, 75, 77.5, 75, 80],
        "Back Squat": [95, 100, 95, 105, 107.5, 105, 110, 115, 110, 120],
        Deadlift: [125, 130, 135, 130, 140, 145, 140, 145, 150],
        "Landmine Row": [40, 45, 42.5, 45, 50, 52.5, 50, 55],
        "Pull-up": [0],
      };
      for (const [name, weights] of Object.entries(trends)) {
        weights.reverse().forEach((kg, i) => {
          const d = new Date();
          d.setDate(d.getDate() - i * 5);
          logs.push({
            exercise: name,
            date: d.toLocaleDateString("sv-SE"),
            sets: [
              { kg, reps: 5 },
              { kg, reps: 6 },
            ],
            id: crypto.randomUUID(),
            revision: 1,
          });
        });
      }
      localStorage.setItem("gym.log", JSON.stringify(logs));
    });
    await page.reload();
    await btn(page, "Charts").click();
    await expect(page.locator(".chartGrid article")).toHaveCount(5);
    await expect(page.locator(".chartGrid .plot")).toHaveCount(5);
    await expect(page.locator(".chartGrid .num").first()).toContainText(
      "80 kg",
    );
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "test-results/grid" + width + ".png" });
    await expect(
      page.evaluate(() => document.documentElement.scrollWidth),
    ).resolves.toBe(width);
    await btn(page, "Volume").click();
    await expect(page.locator(".chartGrid .num").first()).toContainText(
      "880 kg",
    );
    await btn(page, "1M").click();
    await btn(page, "Bench Press").click();
    await expect(btn(page, "Volume")).toHaveAttribute("aria-pressed", "true");
    await btn(page, "Back to charts").click();
    await expect(btn(page, "1M")).toHaveAttribute("aria-pressed", "true");
    await btn(page, "Est. 1RM").click();
    await expect(page.getByText("No weighted sets of 1–10 reps")).toBeVisible();
    await btn(page, "Top weight").click();
    await btn(page, "All").click();
    await btn(page, "Combined").click();
    await expect(page.locator(".combined polyline")).toHaveCount(5);
    await page.screenshot({ path: "test-results/combined" + width + ".png" });
    await expect(
      page.evaluate(() => document.documentElement.scrollWidth),
    ).resolves.toBe(width);
    await btn(page, "Deadlift").click();
    await expect(page.locator(".combined polyline")).toHaveCount(4);
    await page.getByRole("slider").press("Home");
    await expect(page.locator(".legend b").first()).toHaveText("60");
    await btn(page, "Latest").click();
    await btn(page, "Show all").click();
    await btn(page, "Open Landmine Row").click();
    await expect(page.locator("h1")).toHaveText("Landmine Row");
    await btn(page, "Back to charts").click();
    await expect(page.locator(".combined polyline")).toHaveCount(5);
    await btn(page, "Find exercise").click();
    await expect(page.getByRole("searchbox")).toBeFocused();
  });
