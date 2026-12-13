import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";

const home = mkdtempSync(join(tmpdir(), "typeset-test-"));
const address = "127.0.0.1:16782";
const paseo = (...args: string[]) => execFileSync("paseo", [...args, "--home", home], { timeout: 30000 });
const browser = await chromium.launch();

async function openPaseo() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  page.setDefaultTimeout(12000);
  await page.goto(`http://${address}`);
  await page.getByText("Typeset (paseo-typeset)", { exact: true }).waitFor();
  await page.getByText("Allow", { exact: true }).evaluate(button => button.click());
  await page.locator("style#paseo-typeset").waitFor({ state: "attached" });
  return page;
}

async function settings(page: Page) {
  await page.keyboard.press("Escape");
  await page.getByTestId("sidebar-settings").evaluate(button => button.click());
  await page.getByText("Plugins", { exact: true }).first().click();
  await page.getByText("Typeset", { exact: true }).first().click();
  await page.locator('[data-typeset-sample="article"] .enrm-text h2').waitFor();
}

try {
  paseo("daemon", "config", "set", "daemon.listen", address);
  paseo("daemon", "config", "set", "features.webUi.enabled", "true");
  paseo("daemon", "config", "set", "pluginsEnabled", "true");
  paseo("daemon", "start", "--timeout", "20");
  paseo("plugin", "add", process.cwd());
  const [page, other] = await Promise.all([openPaseo(), openPaseo()]);
  await settings(page);
  await page.getByRole("radio", { name: "Editorial" }).click();
  const preview = page.locator('[data-typeset-sample="article"]');
  await other.waitForFunction(() => document.getElementById("paseo-typeset")?.textContent?.includes("Typeset Fraunces"));
  await page.getByText("Full width", { exact: true }).click();
  await page.getByText("Comfortable · 72 characters", { exact: true }).click();
  await other.waitForFunction(() => document.getElementById("paseo-typeset")?.textContent?.includes("72ch"));
  await page.evaluate(async () => { await document.fonts.ready; });
  assert.match(await preview.locator("h2").evaluate(node => getComputedStyle(node).fontFamily), /Fraunces/);
  if (process.env.TYPESET_CAPTURE) {
    const top = await page.getByText("Reading style", { exact: true }).boundingBox();
    const bottom = await preview.boundingBox();
    assert.ok(top && bottom);
    await page.screenshot({ path: process.env.TYPESET_CAPTURE, clip: {
      x: bottom.x - 16, y: top.y - 12, width: bottom.width + 32, height: bottom.y + bottom.height - top.y + 28,
    } });
  }
  await page.getByText("Quotes & tables", { exact: true }).click();
  await preview.locator("table").waitFor();
  await page.getByText("Reset", { exact: true }).click();
  await other.waitForFunction(() => !document.getElementById("paseo-typeset")?.textContent?.includes("72ch"));
  console.log("Paseo: native preview, settings sync and reset passed");
} finally {
  await browser.close();
  paseo("daemon", "stop");
  rmSync(home, { recursive: true, force: true });
}
