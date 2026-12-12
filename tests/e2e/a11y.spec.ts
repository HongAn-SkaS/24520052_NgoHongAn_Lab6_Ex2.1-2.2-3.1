import { test, expect } from "@playwright/test";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { auditSource } from "../../src/lib/a11y.js";

const fixture = (name: string) => path.resolve("tests/e2e/fixtures", name);
const url = (name: string) => pathToFileURL(fixture(name)).href;

test.describe("static audit agrees with the live accessibility tree", () => {
  test("bad.html: audit flags it AND the browser exposes no usable Like button", async ({ page }) => {
    const findings = auditSource(await fs.readFile(fixture("bad.html"), "utf8"), "bad.html");
    expect(findings.map((f) => f.rule).sort()).toEqual(["button-no-accessible-name", "clickable-non-button"]);

    await page.goto(url("bad.html"));
    await expect(page.getByRole("button", { name: "Like" })).toHaveCount(0);
  });

  test("good.html: audit is clean AND the button works with the keyboard", async ({ page }) => {
    expect(auditSource(await fs.readFile(fixture("good.html"), "utf8"), "good.html")).toEqual([]);

    await page.goto(url("good.html"));
    const like = page.getByRole("button", { name: "Like" });
    await expect(like).toHaveAttribute("aria-pressed", "false");
    await like.focus();
    await page.keyboard.press("Enter");
    await expect(like).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#n")).toHaveText("1");
    await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
  });

  test("good.html: accessibility tree snapshot lists named buttons", async ({ page }) => {
    await page.goto(url("good.html"));
    const tree = await page.locator("body").ariaSnapshot();
    expect(tree).toContain('button "Like"');
    expect(tree).toContain('button "Share"');
  });
});
