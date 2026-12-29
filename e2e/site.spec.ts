import { expect, test } from "@playwright/test";

test("the front page has a title", async ({ page }) => {
	const response = await page.goto("/");
	expect(response?.status()).toBe(200);
	await expect(page).toHaveTitle("3D gallery");
});

test("an unknown page is a 404 with the 404 page", async ({ page }) => {
	const response = await page.goto("/nope");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading")).toHaveText("Page not found");
});

test("an unknown API path is a JSON 404", async ({ page }) => {
	const response = await page.goto("/api/nope");
	expect(response?.status()).toBe(404);
	expect(response?.headers()["content-type"]).toBe("application/json");
	expect(await response?.json()).toEqual({ error: "not_found" });
});
