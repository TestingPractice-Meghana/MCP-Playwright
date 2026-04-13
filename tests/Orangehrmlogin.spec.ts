import { test, expect, Page } from "@playwright/test";

const BASE_URL = "https://opensource-demo.orangehrmlive.com";
const VALID_USERNAME = "Admin";
const VALID_PASSWORD = "admin123";

// Page Object Model for the Login Page
class LoginPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto(`${BASE_URL}/web/index.php/auth/login`);
  }

  async fillUsername(username: string) {
    await this.page
      .getByPlaceholder("Username")
      .fill(username);
  }

  async fillPassword(password: string) {
    await this.page
      .getByPlaceholder("Password")
      .fill(password);
  }

  async clickLogin() {
    await this.page.getByRole("button", { name: "Login" }).click();
  }

  async login(username: string, password: string) {
    await this.fillUsername(username);
    await this.fillPassword(password);
    await this.clickLogin();
  }

  async getErrorMessage() {
    return this.page.locator(".oxd-alert-content-text");
  }

  async getTitle() {
    return this.page.locator(".orangehrm-login-title");
  }
}

// ─── Test Suite ───────────────────────────────────────────────────────────────

test.describe("OrangeHRM Login", () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  // ── Positive Tests ──────────────────────────────────────────────────────────

  test("should display the login page correctly", async ({ page }) => {
    await expect(page).toHaveTitle(/OrangeHRM/);
    await expect(page.getByPlaceholder("Username")).toBeVisible();
    await expect(page.getByPlaceholder("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Login" })).toBeVisible();
  });

  test("should login successfully with valid credentials", async ({ page }) => {
    await loginPage.login(VALID_USERNAME, VALID_PASSWORD);

    // Should redirect to dashboard
    await expect(page).toHaveURL(/dashboard/);
    await expect(
      page.getByRole("heading", { name: "Dashboard" })
    ).toBeVisible();
  });

  test("should show the user menu after successful login", async ({ page }) => {
    await loginPage.login(VALID_USERNAME, VALID_PASSWORD);

    await expect(page.locator(".oxd-userdropdown-name")).toBeVisible();
  });

  test("should logout successfully after login", async ({ page }) => {
    await loginPage.login(VALID_USERNAME, VALID_PASSWORD);
    await page.waitForURL(/dashboard/);

    // Open user dropdown and logout
    await page.locator(".oxd-userdropdown-tab").click();
    await page.getByRole("menuitem", { name: "Logout" }).click();

    // Should redirect back to login
    await expect(page).toHaveURL(/login/);
    await expect(page.getByPlaceholder("Username")).toBeVisible();
  });

  // ── Negative Tests ──────────────────────────────────────────────────────────

  test("should show error for invalid username and password", async ({
    page,
  }) => {
    await loginPage.login("wrongUser", "wrongPass");

    const error = await loginPage.getErrorMessage();
    await expect(error).toBeVisible();
    await expect(error).toContainText("Invalid credentials");
  });

  test("should show error for valid username but wrong password", async ({
    page,
  }) => {
    await loginPage.login(VALID_USERNAME, "wrongPassword");

    const error = await loginPage.getErrorMessage();
    await expect(error).toBeVisible();
    await expect(error).toContainText("Invalid credentials");
  });

  test("should show validation error for empty username", async ({ page }) => {
    await loginPage.fillPassword(VALID_PASSWORD);
    await loginPage.clickLogin();

    await expect(page.locator(".oxd-input-field-error-message")).toBeVisible();
  });

  test("should show validation error for empty password", async ({ page }) => {
    await loginPage.fillUsername(VALID_USERNAME);
    await loginPage.clickLogin();

    await expect(page.locator(".oxd-input-field-error-message")).toBeVisible();
  });

  test("should show validation errors for both fields empty", async ({
    page,
  }) => {
    await loginPage.clickLogin();

    const errors = page.locator(".oxd-input-field-error-message");
    await expect(errors).toHaveCount(2);
  });

  // ── Security Tests ──────────────────────────────────────────────────────────

  test("should mask the password field", async ({ page }) => {
    const passwordInput = page.getByPlaceholder("Password");
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("should not navigate to dashboard without login", async ({ page }) => {
    await page.goto(`${BASE_URL}/web/index.php/dashboard/index`);

    // Should redirect to login page
    await expect(page).toHaveURL(/login/);
  });

  // ── UI / Accessibility Tests ────────────────────────────────────────────────

  test("should allow tab navigation between fields", async ({ page }) => {
    await page.getByPlaceholder("Username").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByPlaceholder("Password")).toBeFocused();
  });

  test("should submit form on pressing Enter in password field", async ({
    page,
  }) => {
    await loginPage.fillUsername(VALID_USERNAME);
    await page.getByPlaceholder("Password").fill(VALID_PASSWORD);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/dashboard/);
  });

  test("should show the OrangeHRM logo", async ({ page }) => {
    await expect(page.locator(".orangehrm-login-branding img")).toBeVisible();
  });
});