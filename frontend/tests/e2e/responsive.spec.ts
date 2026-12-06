import { test, expect } from "@playwright/test";

const VIEWPORTS = [
  { name: "compact-320", width: 320, height: 700 },
  { name: "android-360", width: 360, height: 800 },
  { name: "standard-390", width: 390, height: 844 },
  { name: "large-430", width: 430, height: 932 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "wide-1920", width: 1920, height: 1080 },
];

for (const vp of VIEWPORTS) {
  test(`responsive & zero-overflow check at ${vp.name}`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("One Journey");

    const overflowHome = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowHome).toBe(false);

    const brokenImages = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.src);
    });
    expect(brokenImages).toEqual([]);

    await page.goto("/compare?from=salem&to=chennai", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("salem", { ignoreCase: true });
    const overflowCompare = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowCompare).toBe(false);

    expect(pageErrors).toEqual([]);
  });
}

test("end-to-end travel workflows: AI chat, itinerary, budget, live status, and login", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.setViewportSize({ width: 1280, height: 800 });

  // 1. AI Assistant live query
  await page.goto("/ai-assistant", { waitUntil: "networkidle" });
  await page.getByPlaceholder(/Compare train and bus/i).fill("Compare train and bus from Salem to Chennai");
  await page.getByRole("button", { name: /Send/i }).click();
  await expect(page.locator("body")).toContainText("Salem", { timeout: 10000 });

  // 2. Budget Optimizer real-time output
  await page.goto("/budget-optimizer", { waitUntil: "networkidle" });
  await expect(page.locator("h1")).toContainText("Interactive Trip Budget Planner");
  await expect(page.locator("body")).toContainText("Optimize with AI");

  // 3. Itinerary Generator
  await page.goto("/itinerary", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Generate$/i }).click();
  await expect(page.locator("body")).toContainText("Day 1", { timeout: 10000 });

  // 4. Live Status honest unavailability
  await page.goto("/live-status", { waitUntil: "networkidle" });
  await expect(page.locator("body")).toContainText("INTEGRATION_PENDING");

  // 5. Tourist Guide & Accommodation
  await page.goto("/tourist-guide?destination=chennai", { waitUntil: "networkidle" });
  await expect(page.locator("body")).toContainText("Marina Beach");
  await expect(page.locator("body")).toContainText("Fort St. George");

  await page.goto("/accommodation?destination=chennai", { waitUntil: "networkidle" });
  await expect(page.locator("body")).toContainText("Marina Horizon Suites");

  // 6. Production auth stays real; guest access remains available without demo credentials.
  await page.goto("/login", { waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: /Use Demo Traveller/i })).toHaveCount(0);
  await page.getByRole("button", { name: /Continue as Guest/i }).click();
  await page.waitForURL("**/", { timeout: 10000 });
  await expect(page.locator("h1")).toContainText("One Journey");

  // 7. Route Planner zoom controls
  await page.goto("/route-planner?from=salem&to=chennai", { waitUntil: "networkidle" });
  await expect(page.locator("h1")).toContainText("Multimodal Route Planner");
  await page.getByRole("button", { name: /Zoom in map/i }).click();

  expect(pageErrors).toEqual([]);
});
