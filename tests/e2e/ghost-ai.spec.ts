import { expect, test } from "@playwright/test";

test.describe("Ghost AI End-to-End Smoke & Auth Guards", () => {
  test("unauthenticated root redirects to /sign-in", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("unauthenticated /editor redirects to /sign-in", async ({ page }) => {
    await page.goto("/editor");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("unauthenticated API routes return 401 JSON", async ({ request }) => {
    const res = await request.get("/api/projects");
    expect(res.status()).toBe(401);
  });

  test("GET /api/health returns structured readiness payload", async ({
    request,
  }) => {
    const res = await request.get("/api/health");
    expect([200, 503]).toContain(res.status());
    const body = await res.json();
    expect(body).toHaveProperty("status");
    expect(body).toHaveProperty("checks.database");
    expect(body).toHaveProperty("checks.environment");
  });
});
