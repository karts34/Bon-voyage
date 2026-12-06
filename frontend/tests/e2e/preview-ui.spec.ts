import { expect, test } from "@playwright/test";

test("homepage tools and cinematic login render at mobile and desktop sizes", async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844, name: "mobile" },
    { width: 1440, height: 900, name: "desktop" },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Travel Intelligence Tools/i })).toBeVisible();
    const toolsSection = page.locator("section").filter({ has: page.getByRole("heading", { name: /Travel Intelligence Tools/i }) });

    const toolLinks = [
      "/compare", "/route-planner", "/ai-assistant", "/budget-optimizer",
      "/tourist-guide", "/accommodation", "/itinerary", "/live-status",
    ];
    for (const href of toolLinks) await expect(toolsSection.locator(`a[href^="${href}"]`)).toBeVisible();

    await toolsSection.locator("img").evaluateAll((images) => images.forEach((img) => { (img as HTMLImageElement).loading = "eager"; }));
    await expect.poll(() => toolsSection.locator("img").evaluateAll((images) => images.every((img) => (img as HTMLImageElement).naturalWidth > 0))).toBe(true);

    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(horizontalOverflow).toBe(false);
    const failedImages = await page.locator("img").evaluateAll((images) =>
      images.filter((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth === 0).map((img) => (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src),
    );
    expect(failedImages).toEqual([]);
    await page.screenshot({ path: `test-results/${viewport.name}-homepage.png`, fullPage: true });

    await page.goto("/login", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();
    await expect(page.getByRole("img", { name: /BON VOYAGE/i })).toBeVisible();
    const loadedBrand = await page.getByRole("img", { name: /BON VOYAGE/i }).evaluate((img: HTMLImageElement) => img.naturalWidth > 0);
    expect(loadedBrand).toBe(true);
    const backgroundLoaded = await page.locator('img[src*="login-cinematic.webp"]').evaluate((img: HTMLImageElement) => img.naturalWidth > 0);
    expect(backgroundLoaded).toBe(true);
    await page.screenshot({ path: `test-results/${viewport.name}-login.png`, fullPage: true });
  }
});
