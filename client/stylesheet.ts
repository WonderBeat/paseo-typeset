import { usesScriptTitles, type TypesetSettings } from "../shared/settings";
import { FACES } from "./fonts/editions";
import { COURGETTE_FACES } from "./fonts/courgette";
import { INITIAL_FACES, type InitialFace } from "./fonts/initials";


// This plugin typechecks without the DOM library. Declare only what it uses.
interface StyleElement {
  id: string;
  textContent: string | null;
  remove(): void;
}
interface MiniDocument {
  getElementById(id: string): StyleElement | null;
  createElement(tag: "style"): StyleElement;
  querySelectorAll(selector: string): { length: number };
  head: { appendChild(node: StyleElement): void };
}

const STYLE_ID = "paseo-typeset";

function getDocument(): MiniDocument | null {
  const doc = (globalThis as { document?: MiniDocument }).document;
  return doc ?? null;
}

/** Roots the host's font rule targets; prefixing with an id beats `:is(#root, #overlay-root) *:not(...)`. */
const ROOTS = ":is(#root, #overlay-root)";
/** Chat and Markdown prose containers (react-native-web renders testID as data-testid). */
const ASSISTANT = ':is([data-testid="assistant-message"], [data-typeset-sample="article"])';
const QUESTION = ':is([data-testid="user-message"], [data-typeset-sample="user"])';
const MARKDOWN = `:is(${ASSISTANT}, [data-testid="markdown-preview-frame"])`;
const PROSE = `:is(${MARKDOWN}, ${QUESTION})`;
/** Code surfaces are marked by the host with data-pmono. */
const NOT_CODE = ":not([data-pmono]):not([data-pmono] *):where(:not(code, code *, pre, pre *, .katex, .katex *))";
/**
 * Rendered Markdown in assistant replies and Markdown previews. The renderer
 * (react-native-enriched-markdown, web) emits real h1-h6/p/blockquote/table
 * elements inside `.enrm-text`, with inline styles, hence the !important below.
 */
const BODY = ':is(.enrm-text, [data-typeset-sample="body"])';
const ARTICLE = `${ROOTS} ${MARKDOWN} ${BODY}`;
const USER = `${ROOTS} ${QUESTION}`;
const TOOL_ROWS = `${ROOTS} :is([data-testid="tool-call-badge"], [data-testid="tool-call-group"],
  [data-testid="turn-summary"], [data-typeset-sample="tools"])`;
const FOOTER = `${ROOTS} :is([data-testid="turn-footer"], [data-typeset-sample="footer"])`;
const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif';
const SERIF = 'Charter, "Iowan Old Style", Georgia, serif';
const SCRIPT = `"Apple Chancery", "Segoe Print", ${SERIF}`;
const HAIRLINE = "color-mix(in srgb, currentColor 25%, transparent)";

function newspaperRules(s: TypesetSettings): string[] {
  const rules: string[] = [];
  const H = ":is(h1, h2, h3, h4, h5, h6)";
  const openingTitle = ":is(h1, h2):not(:is(h1, h2) ~ *)";
  const script = usesScriptTitles(s.titleStyle);
  const journal = s.edition === "journal";
  const manuscript = s.edition === "manuscript";
  const metadata = s.edition === "classic" ? SANS
    : journal ? '"Typeset IBM Plex Sans", sans-serif' : '"Typeset Inter", sans-serif';
  const bodySize = journal ? 15 : manuscript ? 18 : 17;
  const gap = s.compactParagraphs ? 0.45 : manuscript ? 0.9 : 0.75;

  rules.push(
    `${ARTICLE} > :is(p, ul, ol, blockquote) { margin-block: 0 ${gap}em !important; }`,
    `${ARTICLE} > :last-child { margin-bottom: 0 !important; }`,
    `${ARTICLE} :is(ul, ol) { padding-inline-start: 1.65em !important; list-style-position: outside !important; }`,
    `${ARTICLE} li { padding-inline-start: 0.18em !important; }`,
    `${ARTICLE} li + li, ${ARTICLE} li > :is(ul, ol) { margin-top: ${journal ? 0.16 : 0.32}em !important; }`,
    `${ARTICLE} li::marker { color: color-mix(in srgb, currentColor 60%, transparent); font-size: 0.88em; }`,
    `${ARTICLE} code:not(pre *, [data-pmono] *) {
      font-size: 0.88em !important; line-height: inherit !important;
      font-family: "Typeset IBM Plex Mono", ui-monospace, monospace !important;
      background: color-mix(in srgb, currentColor 8%, transparent) !important;
      border-radius: 0.3em !important; padding: 0.06em 0.28em !important; box-decoration-break: clone;
    }`,
  );
  if (s.edition !== "classic") {
    rules.push(`${ARTICLE} :is(p, ul, ol, th, td)${NOT_CODE} { font-size: ${bodySize}px !important; }`);
  }

  if (s.headings) {
    const scale = journal ? [24, 20, 17, 15, 14, 13] : manuscript ? [34, 28, 23, 18, 16, 15] : [30, 24, 20, 17, 15, 14];
    rules.push(
      ...scale.map((size, index) => `${ARTICLE} h${index + 1} { font-size: ${size}px !important; }`),
      `${ARTICLE} ${H} {
        font-weight: 700 !important; letter-spacing: -0.012em !important; line-height: 1.18 !important;
        margin-top: ${journal ? 0.85 : 1.1}em !important; margin-bottom: 0.35em !important;
        text-wrap: balance; font-feature-settings: "kern", "liga", "lnum" !important;
      }`,
      `${ARTICLE} > ${H}:first-child { margin-top: 0 !important; }`,
      `${ARTICLE} h1 { letter-spacing: -0.02em !important; }`,
      `${ARTICLE} h2 { letter-spacing: -0.015em !important; }`,
      journal ? `${ARTICLE} { counter-reset: typeset-section; }
        ${ARTICLE} > h2::before { counter-increment: typeset-section; content: counter(typeset-section, decimal-leading-zero) "  ";
          font: 400 0.68em "Typeset IBM Plex Mono", monospace; opacity: 0.66; vertical-align: middle; }`
      : `${ARTICLE} > ${openingTitle}::after {
        content: ""; display: block; width: 52px; max-width: 100%; height: 8px; margin-top: 0.18em;
        background: currentColor; opacity: 0.36;
        clip-path: polygon(0 44%, 43% 44%, 50% 0, 57% 44%, 100% 44%, 100% 56%, 57% 56%, 50% 100%, 43% 56%, 0 56%);
      }`,
      // h4-h6 become section kickers.
      // NOT_CODE raises specificity above the chat-font rule, which also uses !important.
      `${ARTICLE} :is(h4, h5, h6)${NOT_CODE}, ${ARTICLE} :is(h4, h5, h6) *${NOT_CODE} { font-family: ${metadata} !important; font-weight: 600 !important; font-variant-caps: all-small-caps !important; letter-spacing: 0.08em !important; }`,
    );
  }

  if (s.titleStyle !== "inherit") {
    const heading = `${ARTICLE} :is(h1, h2, h3)`;
    const title = `${heading}${NOT_CODE}`;
    const font = {
      serif: SERIF,
      script: SCRIPT,
      courgette: `"Typeset Courgette", ${SERIF}`,
      fraunces: `"Typeset Fraunces", "Typeset Source Serif 4", ${SERIF}`,
      plex: `"Typeset IBM Plex Serif", ${SERIF}`,
      manuscript: `"Typeset Cormorant Garamond", ${SERIF}`,
    }[s.titleStyle];
    if (s.titleStyle === "manuscript") {
      const opening = `${ARTICLE} > ${openingTitle}`;
      rules.push(`${opening}${NOT_CODE}, ${opening} *${NOT_CODE} {
        font-family: "Typeset Courgette", "Typeset Cormorant Garamond", ${SERIF} !important; font-weight: 400 !important;
        line-height: 1.35 !important; letter-spacing: normal !important; word-spacing: 0.1em !important;
      }`);
    }
    rules.push(
      `${title}, ${heading} *${NOT_CODE} { font-family: ${font} !important; }`,
      script
        ? `${title} { zoom: 1.232; font-weight: 400 !important; letter-spacing: normal !important;
            word-spacing: 0.16em !important; line-height: 1.5 !important; }`
        : `${title} { font-weight: 700 !important; }`,
    );
  }

  if (s.dropCap) {
    // The lede: the paragraph right after the message's first h1/h2, not the preamble before it.
    const lede = `${ROOTS} ${ASSISTANT} ${BODY} > ${openingTitle} + p`;
    const face: InitialFace | null =
      script ? null
      : s.dropCapStyle === "illuminated" ? INITIAL_FACES.fraktur
      : s.dropCapStyle === "gotisch" ? INITIAL_FACES.gotisch
      : s.dropCapStyle === "uncial" ? INITIAL_FACES.uncial
      : null;
    if (face) {
      rules.push(
        `${lede}::first-letter { float: left; font-family: "${face.family}", ${manuscript ? '"Typeset EB Garamond"' : '"Typeset Source Serif 4"'}, serif !important; font-weight: ${face.weight} !important; font-style: normal !important; font-size: ${face.fontSize}; line-height: ${face.lineHeight}; padding: ${face.padding}; margin-left: -0.04em; font-feature-settings: normal; }`,
      );
    } else {
      rules.push(
      `${lede}::first-letter { float: left; font-size: 3.15em; line-height: 0.82; font-weight: 700; padding: 0.07em 0.09em 0 0; font-feature-settings: "lnum"; }`,
      );
    }
  }

  if (s.pullQuotes) {
    rules.push(
      // zoom scales the renderer's inline px font sizes; em cannot.
      `${ARTICLE} blockquote { zoom: 1.1; background: transparent !important; border: none !important; border-left: 2px solid currentColor !important; border-radius: 0 !important; margin-left: 0 !important; padding: 0.1em 0 0.1em 0.9em !important; }`,
      `${ARTICLE} blockquote, ${ARTICLE} blockquote * { font-style: italic !important; }`,
      `${ARTICLE} blockquote p { line-height: 1.45 !important; }`,
    );
  }

  if (s.financialTables) {
    const ruled = s.tableStyle === "ruled";
    const edge = ruled ? "1.5px solid currentColor" : "none";
    const border = s.tableStyle === "grid" ? `1px solid ${HAIRLINE}` : "none";
    rules.push(
      `${ARTICLE} div:has(> table) { background: transparent !important; border: none !important; border-radius: 0 !important; }`,
      `${ARTICLE} table {
        border-collapse: collapse !important; background: transparent !important;
        border: none !important; border-block: ${edge} !important;
        font-variant-numeric: lining-nums tabular-nums !important;
      }`,
      `${ARTICLE} :is(thead, tbody, tr) { background: transparent !important; }`,
      `${ARTICLE} :is(th, td) {
        background: transparent !important; border: ${border} !important;
        padding: ${ruled ? "0.3em 1.1em 0.3em 0" : "0.35em 0.65em"} !important;
      }`,
      `${ARTICLE} th { font-weight: 700 !important; }`,
    );
    if (ruled) {
      rules.push(
        `${ARTICLE} :is(th, td):last-child { padding-right: 0 !important; }`,
        `${ARTICLE} tr:not(:last-child) td { border-bottom: 1px solid ${HAIRLINE} !important; }`,
        `${ARTICLE} th { border-bottom: 1px solid currentColor !important; }`,
      );
    } else {
      rules.push(`${ARTICLE} th { background: color-mix(in srgb, currentColor 12%, transparent) !important; }`);
      if (s.tableStyle === "striped") {
        rules.push(`${ARTICLE} tbody tr:nth-child(even) td {
          background: color-mix(in srgb, currentColor 6%, transparent) !important;
        }`);
      }
    }
  }

  if (s.userDeck) {
    rules.push(
      // Mute once on the container; a per-element color-mix on currentColor compounds with nesting.
      `${USER} { zoom: 0.94; opacity: 0.82; }`,
      `${USER}, ${USER} *:not(button):not([role="button"]):not(img):not(svg):not(svg *) { background-color: transparent !important; border-color: transparent !important; box-shadow: none !important; }`,
      `${USER} *${NOT_CODE} { font-style: italic !important; }`,
    );
  }

  if (s.quietTools) {
    const text = `${TOOL_ROWS} *${NOT_CODE}:not(.enrm-text):not(.enrm-text *):not(svg):not(svg *)`;
    rules.push(
      `${text} { font-family: ${metadata} !important; font-size: 12px !important; line-height: 1.4 !important;
        font-variant-caps: normal !important; letter-spacing: 0.005em !important; font-style: normal !important; }`,
      `${TOOL_ROWS}:where(:not(${TOOL_ROWS} *)) { border-inline-start: 1px solid ${HAIRLINE};
        padding-inline-start: 0.65em; opacity: 0.72; transition: opacity 120ms ease; }`,
      `${TOOL_ROWS}:hover, ${TOOL_ROWS}:focus-within { opacity: 1; }`,
    );
  }

  if (s.creditFooter) {
    rules.push(
      `${FOOTER} *${NOT_CODE}:not(svg):not(svg *) { font-family: ${metadata} !important; font-variant-caps: normal !important; text-transform: none !important; letter-spacing: 0.01em !important; font-variant-numeric: tabular-nums !important; }`,
      `${FOOTER} { opacity: 0.55; transition: opacity 120ms ease; }`,
      `${FOOTER}:hover, ${FOOTER}:focus-within { opacity: 1; }`,
    );
  }

  return rules;
}

/** Mirrors the host's own sanitising of the Interface font value. */
function sanitizeFontList(value: string): string {
  return value.replace(/[<>{}();\\]/g, "").replace(/[\r\n]/g, " ").trim();
}

function buildRules(settings: TypesetSettings): string {
  const rules: string[] = [];
  if (settings.readingWidth !== "full") {
    rules.push(`${ARTICLE} > :is(p, ul, ol, blockquote, dl):not(:has(img, svg, pre, table, [data-pmono])) {
      max-inline-size: ${settings.readingWidth}ch !important; box-sizing: border-box; overflow-wrap: anywhere;
    }`);
  }

  if (settings.smoothing !== "off") {
    const scope = settings.smoothing === "app" ? ROOTS : `${ROOTS} ${PROSE}`;
    rules.push(
      `${scope}, ${scope} * { -webkit-font-smoothing: auto !important; -moz-osx-font-smoothing: auto !important; }`,
    );
  }

  if (settings.typography) {
    rules.push(
      `${ROOTS} *${NOT_CODE} { text-rendering: optimizeLegibility; font-optical-sizing: auto; font-kerning: normal; }`,
    );
  }

  const prose = `${ROOTS} ${PROSE} *${NOT_CODE}`;
  const features = ['"kern"', '"liga"', '"calt"'];
  if (settings.oldstyleNumerals) features.push('"onum"', '"pnum"');
  if (settings.typography || settings.oldstyleNumerals) {
    rules.push(`${prose} { font-feature-settings: ${features.join(", ")}; }`);
  }

  const font = sanitizeFontList(settings.chatFont);
  if (font.length > 0) {
    rules.push(`${prose} { font-family: ${font} !important; }`);
  }

  if (settings.chatLineHeight !== "default") {
    rules.push(`${prose} { line-height: ${settings.chatLineHeight} !important; }`);
  }

  rules.push(...newspaperRules(settings));

  return rules.join("\n");
}

const fontFaces = new Map<string, readonly string[]>(Object.entries(FACES));
fontFaces.set("Typeset Courgette", COURGETTE_FACES);
for (const face of Object.values(INITIAL_FACES)) {
  fontFaces.set(face.family, [`@font-face { font-family: "${face.family}"; font-style: normal;
    font-weight: ${face.weightRange}; font-display: swap; src: url(data:font/ttf;base64,${face.base64}) format("truetype"); }`]);
}

export function usedFamilies(css: string) {
  return [...fontFaces.keys()].filter(family => css.includes(family));
}

export function fontCss(families: string[]): string {
  return families.flatMap(family => fontFaces.get(family) ?? []).join("\n");
}

export function buildCss(settings: TypesetSettings): string {
  const rules = buildRules(settings);
  return `${fontCss(usedFamilies(rules))}\n${rules}`;
}

const FONT_ID = `${STYLE_ID}-fonts`;
let installedFamilies = "";

function sheet(doc: MiniDocument, id: string) {
  const existing = doc.getElementById(id);
  if (existing) return existing;
  const style = doc.createElement("style");
  style.id = id;
  doc.head.appendChild(style);
  return style;
}

/** Installs or updates the stylesheet. No-op on iOS and Android, which have no document. */
export function applyTypeset(settings: TypesetSettings): void {
  const doc = getDocument();
  if (!doc) return;
  const rules = buildRules(settings);
  const families = usedFamilies(rules);
  const key = families.join(",");
  if (installedFamilies !== key || !doc.getElementById(FONT_ID)) {
    sheet(doc, FONT_ID).textContent = fontCss(families);
    installedFamilies = key;
  }
  const style = sheet(doc, STYLE_ID);
  if (style.textContent !== rules) style.textContent = rules;
}

export function removeTypeset(): void {
  getDocument()?.getElementById(STYLE_ID)?.remove();
  getDocument()?.getElementById(FONT_ID)?.remove();
  installedFamilies = "";
}

export interface TypesetDiagnostics {
  web: boolean;
  installed: boolean;
  hostFontRule: boolean;
  assistantMessages: number;
  userMessages: number;
  markdownPreviews: number;
  headings: number;
  blockquotes: number;
  tables: number;
  toolRows: number;
  turnFooters: number;
}

export function diagnose(): TypesetDiagnostics {
  const doc = getDocument();
  if (!doc) {
    return {
      web: false, installed: false, hostFontRule: false, assistantMessages: 0, userMessages: 0,
      markdownPreviews: 0, headings: 0, blockquotes: 0, tables: 0, toolRows: 0, turnFooters: 0,
    };
  }
  const count = (id: string) => doc.querySelectorAll(`[data-testid="${id}"]`).length;
  const all = (selector: string) => doc.querySelectorAll(selector).length;
  return {
    web: true,
    installed: doc.getElementById(STYLE_ID) !== null,
    hostFontRule: doc.getElementById("paseo-ui-font") !== null,
    assistantMessages: count("assistant-message"),
    userMessages: count("user-message"),
    markdownPreviews: count("markdown-preview-frame"),
    headings: all(".enrm-text :is(h1, h2, h3, h4, h5, h6)"),
    blockquotes: all(".enrm-text blockquote"),
    tables: all(".enrm-text table"),
    toolRows: count("tool-call-badge") + count("tool-call-group") + count("turn-summary"),
    turnFooters: count("turn-footer"),
  };
}
