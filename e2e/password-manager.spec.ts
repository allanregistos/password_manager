import { expect, test } from "@playwright/test";

import {
  loadPortalE2EEnvironment,
  requirePortalE2ECredentials,
  resolvePortalTestURL,
} from "./support";

const environment = loadPortalE2EEnvironment();

test("opens the password generator and creates a local password", async ({
  page,
}) => {
  const credentials = requirePortalE2ECredentials(environment);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(resolvePortalTestURL(environment, "/login"));
  await page
    .getByLabel("Username or email", { exact: true })
    .fill(credentials.account);
  await page.getByLabel("Password", { exact: true }).fill(credentials.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  const generatorLink = page.getByRole("link", {
    name: "Password generator",
    exact: true,
  });
  await expect(generatorLink).toBeVisible();
  await generatorLink.click();
  await expect(page.getByRole("heading", { name: "Password generator" })).toBeVisible();

  const generatedPassword = page.locator('div[aria-live="polite"]');
  await page.getByRole("button", { name: "Generate password" }).click();
  await expect(generatedPassword).not.toHaveText("Your password will appear here.");
  const value = (await generatedPassword.textContent())?.trim() ?? "";
  expect(value).toHaveLength(20);
  expect(value).not.toMatch(/[Il1O0]/);
  expect(pageErrors).toEqual([]);
});
