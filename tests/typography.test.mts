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

test("reading width narrows prose without changing code, tables or diagrams", async () => {
  const page = await browser.newPage();
  await page.setContent(`<style>table, svg { width: 100% }</style><div id="root">
    <div data-testid="markdown-preview-frame"><div class="enrm-text">
      ${markup}<p><svg height="40"><rect width="100%" height="20" /></svg></p>
      <ul><li>A list</li></ul><blockquote>Quoted text</blockquote>
    </div></div></div>`);
  const article = page.locator(".enrm-text");
  const full = await article.evaluate(node => node.clientWidth);
  const widths: number[] = [];
  let original: Buffer | undefined;
  for (const readingWidth of ["full", "58", "72", "88", "full"]) {
    const settings = typesetSchema.parse({ ...editionPatch("journal"), readingWidth });
    const sheet = await page.addStyleTag({ content: buildCss(settings) });
    await page.evaluate(async () => { await document.fonts.ready; });
    const width = await page.locator("p").first().evaluate(node => node.clientWidth);
    if (readingWidth === "full") {
      assert.equal(width, full);
      const image = await article.screenshot();
      if (original) assert.ok(image.equals(original), "reset should restore the original pixels");
      original = image;
    } else {
      widths.push(width);
      for (const selector of ["ul", "blockquote"]) {
        assert.ok(await page.locator(selector).evaluate(node => node.clientWidth) < full - 100);
      }
    }
    for (const selector of ["pre", "table", "p:has(svg)"]) {
      assert.equal(await page.locator(selector).evaluate(node => node.clientWidth), full);
    }
    await sheet.evaluate(node => node.remove());
  }
  assert.ok(widths[0] < widths[1] && widths[1] < widths[2] && widths[2] < full);
  await page.close();
});

for (const [edition, body, opening, heading, metadata] of [
  ["editorial", "Source Serif 4", "Fraunces", "Fraunces", "Inter"],
  ["journal", "IBM Plex Sans", "IBM Plex Serif", "IBM Plex Serif", "IBM Plex Sans"],
  ["manuscript", "EB Garamond", "Courgette", "Cormorant Garamond", "Inter"],
] as const) {
  test(`${edition}: render offline with bundled fonts, leaving fenced code independent`, async () => {
    const page = await browser.newPage();
    const settings = typesetSchema.parse({ tableStyle: "grid", ...editionPatch(edition) });
    assert.equal(settings.tableStyle, "grid");
    await page.context().setOffline(true);
    const sample = "Łódź Привет";
    await page.setContent(`<div id="root"><div data-testid="assistant-message">
      <div class="enrm-text"><h1>${sample}</h1>${markup}
        <h3>${sample}</h3><h4>${sample}</h4>
        <p id="body">${sample}</p><p><em>${sample}</em> <strong>${sample}</strong> <code id="inline">${sample}</code></p>
      </div><div data-testid="turn-footer"><span>${sample}</span></div>
    </div></div>`);
    await page.addStyleTag({ content: buildCss(settings) });
    await page.evaluate(async () => { await document.fonts.ready; });

    // Computed CSS lists the requested family even when the OS supplies missing glyphs.
    const session = await page.context().newCDPSession(page);
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument");
    const expected = {
      h1: opening, h2: heading, h3: heading, h4: metadata, "#body": body, em: body, strong: body,
      "#inline": "IBM Plex Mono", "[data-testid=turn-footer] span": metadata,
    };
    for (const [selector, family] of Object.entries(expected)) {
      const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector });
      const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId });
      assert.ok(fonts.some(font => font.familyName.includes(family)), `${selector}: ${JSON.stringify(fonts)}`);
      assert.ok(fonts.every(font => font.isCustomFont), `${selector}: ${JSON.stringify(fonts)}`);
    }
    assert.match(await page.locator("#inline").evaluate(code => getComputedStyle(code).fontFamily), /Plex Mono/);
    assert.doesNotMatch(await page.locator("pre code").evaluate(code => getComputedStyle(code).fontFamily), /Typeset/);
    await page.close();
  });
}
