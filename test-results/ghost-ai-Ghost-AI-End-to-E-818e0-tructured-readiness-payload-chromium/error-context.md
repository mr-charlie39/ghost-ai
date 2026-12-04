# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ghost-ai.spec.ts >> Ghost AI End-to-End Smoke & Auth Guards >> GET /api/health returns structured readiness payload
- Location: tests\e2e\ghost-ai.spec.ts:19:3

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected value: 401
Received array: [200, 503]
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | test.describe("Ghost AI End-to-End Smoke & Auth Guards", () => {
  4  |   test("unauthenticated root redirects to /sign-in", async ({ page }) => {
  5  |     await page.goto("/");
  6  |     await expect(page).toHaveURL(/\/sign-in/);
  7  |   });
  8  | 
  9  |   test("unauthenticated /editor redirects to /sign-in", async ({ page }) => {
  10 |     await page.goto("/editor");
  11 |     await expect(page).toHaveURL(/\/sign-in/);
  12 |   });
  13 | 
  14 |   test("unauthenticated API routes return 401 JSON", async ({ request }) => {
  15 |     const res = await request.get("/api/projects");
  16 |     expect(res.status()).toBe(401);
  17 |   });
  18 | 
  19 |   test("GET /api/health returns structured readiness payload", async ({
  20 |     request,
  21 |   }) => {
  22 |     const res = await request.get("/api/health");
> 23 |     expect([200, 503]).toContain(res.status());
     |                        ^ Error: expect(received).toContain(expected) // indexOf
  24 |     const body = await res.json();
  25 |     expect(body).toHaveProperty("status");
  26 |     expect(body).toHaveProperty("checks.database");
  27 |     expect(body).toHaveProperty("checks.environment");
  28 |   });
  29 | });
  30 | 
```