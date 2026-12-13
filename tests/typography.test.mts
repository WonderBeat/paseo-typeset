import assert from "node:assert/strict";
import { after, test } from "node:test";
import { chromium } from "playwright";
import { editionPatch } from "../client/presets";
import { buildCss } from "../client/stylesheet";
import { typesetSchema } from "../shared/settings";

const browser = await chromium.launch();
after(() => browser.close());

const markup = `
  <h2>Latency</h2><p>Read <code>index.json</code> once.</p>
  <pre data-pmono><code>npm test</code></pre>
  <table><tbody><tr><td>First</td></tr><tr><td>Second</td></tr></tbody></table>`;

for (const colorScheme of ["light", "dark"] as const) {
  test(`${colorScheme}: table styles match the live preview and preserve the original opt-out`, async () => {
    const page = await browser.newPage({ colorScheme });
    await page.setContent(`<style>:root { color-scheme: light dark }</style><div id="root">
      <div data-testid="assistant-message"><div class="enrm-text">${markup}</div></div>
      <div data-typeset-sample="article"><div data-typeset-sample="body">${markup}</div></div>
    </div>`);
    for (const style of ["ruled", "striped", "grid", "default"]) {
      const settings = typesetSchema.parse(style === "default" ? { financialTables: false } : { tableStyle: style });
      const sheet = await page.addStyleTag({ content: buildCss(settings) });
      const tables = await page.locator("table").evaluateAll(elements => elements.map(table => {
        const [first, second] = Array.from(table.querySelectorAll("td"), cell => getComputedStyle(cell));
        return {
          vertical: first.borderLeftStyle === "solid",
          horizontal: first.borderBottomStyle === "solid",
          striped: first.backgroundColor !== second.backgroundColor,
        };
      }));
      const expected = { vertical: style === "grid", horizontal: ["grid", "ruled"].includes(style), striped: style === "striped" };
      assert.deepEqual(tables, [expected, expected], style);
      await sheet.evaluate(element => element.remove());
    }
    await page.close();
  });
}

for (const [edition, family] of [
  ["editorial", "Source Serif 4"], ["journal", "IBM Plex Sans"], ["manuscript", "EB Garamond"],
] as const) {
  test(`${edition}: load bundled body font and keep fenced code independent`, async () => {
    const page = await browser.newPage();
    const settings = typesetSchema.parse({ tableStyle: "grid", ...editionPatch(edition) });
    assert.equal(settings.tableStyle, "grid");
    await page.setContent(`<div id="root"><div data-testid="assistant-message"><div class="enrm-text">${markup}</div></div></div>`);
    await page.addStyleTag({ content: buildCss(settings) });
    const loaded = await page.locator("p").evaluate(async paragraph => {
      const style = getComputedStyle(paragraph);
      const fonts = await document.fonts.load(`${style.fontSize} ${style.fontFamily}`);
      return fonts.map(font => font.family);
    });
    assert.ok(loaded.some(name => name.includes(family)));
    assert.match(await page.locator("p code").evaluate(code => getComputedStyle(code).fontFamily), /Plex Mono/);
    assert.doesNotMatch(await page.locator("pre code").evaluate(code => getComputedStyle(code).fontFamily), /Typeset/);
    await page.close();
  });
}
