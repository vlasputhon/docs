import { test, expect } from "@playwright/test";

test.describe("Основной пользовательский путь (MASTER PROMPT §80)", () => {
  test("логин → главная → автоматы → карточка автомата → аналитика → жидкости → настройки", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "СУХОЙ ТУМАН" })).toBeVisible();

    await page.getByLabel("Email").fill("owner@dryfog.local");
    await page.getByLabel("Пароль").fill("dryfog2026");
    await page.getByRole("button", { name: "Войти" }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { name: "Главная" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Выручка", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Аппараты" }).first().click();
    await expect(page).toHaveURL(/\/automats/);
    await expect(page.getByRole("heading", { name: "Аппараты Сухого тумана" })).toBeVisible();

    await page.getByText("Аппарат Сухого тумана №1").first().click();
    await expect(page).toHaveURL(/\/automats\//);
    await expect(page.getByText("Средний чек")).toBeVisible();

    await page.getByRole("link", { name: "Аналитика" }).first().click();
    await expect(page).toHaveURL(/\/analytics/);
    await expect(page.getByRole("heading", { name: "Аналитика" })).toBeVisible();

    await page.getByRole("link", { name: "Химия" }).first().click();
    await expect(page).toHaveURL(/\/liquids/);
    await expect(page.getByRole("heading", { name: "Химия" })).toBeVisible();

    await page.getByRole("link", { name: "Настройки" }).first().click();
    await expect(page).toHaveURL(/\/settings/);
    await expect(page.getByRole("heading", { name: "Настройки" })).toBeVisible();
  });

  test("неавторизованный доступ к главной перенаправляет на /login", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });
});
