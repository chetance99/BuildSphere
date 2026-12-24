import { expect, test } from "@playwright/test";

test.describe("public routes and auth guards", () => {
  test("redirects protected routes to sign in", async ({ page }) => {
    await page.goto("/works?status=expiring");
    await expect(page).toHaveURL(/\/signin$/);
    await expect(page.getByRole("heading", { name: "BuildSphere" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("shows validation errors when submitting an empty sign-in form", async ({
    page,
  }) => {
    await page.goto("/signin");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.getByText("Email is required")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();
  });

  test("validates email format and toggles password visibility", async ({
    page,
  }) => {
    await page.goto("/signin");
    const email = page.getByPlaceholder("you@example.com");
    const password = page.getByPlaceholder("Enter your password");

    await email.fill("not-an-email");
    await password.fill("secret123");
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();

    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });

  test("renders the not-found page for unknown routes", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(
      page.getByRole("heading", { name: "Page not found" })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Go to Sign In" })).toBeVisible();
  });
});
