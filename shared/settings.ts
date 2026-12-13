import { defineSettings, defineSubscription } from "@getpaseo/plugin";
import { z } from "zod";

export const SMOOTHING_SCOPES = ["app", "chat", "off"] as const;
export const LINE_HEIGHTS = ["default", "1.5", "1.6", "1.7"] as const;
export const DROP_CAP_STYLES = ["plain", "illuminated", "gotisch", "uncial"] as const;

export const typesetSchema = z.object({
  /** Where macOS stroke darkening (font-smoothing: auto) is restored. "off" keeps Paseo's antialiased. */
  smoothing: z.enum(SMOOTHING_SCOPES).default("app"),
  /** Kerning, ligatures, optical sizing, optimizeLegibility on non-code text. */
  typography: z.boolean().default(true),
  /** Old-style (lowercase-height) numerals in chat prose. */
  oldstyleNumerals: z.boolean().default(false),
  /** CSS font-family list for chat and Markdown prose. Empty keeps the Interface font. */
  chatFont: z.string().max(300).default(""),
  /** Unitless line-height for chat prose. */
  chatLineHeight: z.enum(LINE_HEIGHTS).default("default"),
  readingWidth: z.enum(["full", "58", "72", "88"]).default("full"),

  edition: z.enum(["classic", "editorial", "journal", "manuscript"]).default("classic"),

  // Newspaper
  /** Heavier, tighter article headings. */
  headings: z.boolean().default(true),
  titleStyle: z.enum(["inherit", "serif", "script", "courgette", "fraunces", "plex", "manuscript"]).default("inherit"),
  compactParagraphs: z.boolean().default(false),
  /** Drop cap on the first paragraph of assistant replies that contain headings. */
  dropCap: z.boolean().default(true),
  /** plain: the chat font in bold. illuminated (Fraktur), gotisch, uncial: decorative initials in the text colour. */
  dropCapStyle: z.enum(DROP_CAP_STYLES).default("plain"),
  /** Blockquotes as pull quotes: larger italic with a left rule. */
  pullQuotes: z.boolean().default(true),
  /** Keep the original switch as the opt-out for existing settings. */
  financialTables: z.boolean().default(true),
  tableStyle: z.enum(["ruled", "striped", "grid"]).default("ruled"),
  /** User messages as the article deck: smaller, italic, no bubble. */
  userDeck: z.boolean().default(true),
  /** Tool and Thinking rows as quiet small-caps sans metadata. */
  quietTools: z.boolean().default(true),
  /** Turn footer as a small muted credit line. */
  creditFooter: z.boolean().default(true),
  debug: z.boolean().default(false),
});

export type TypesetSettings = z.output<typeof typesetSchema>;

export function usesScriptTitles(style: TypesetSettings["titleStyle"]): boolean {
  return style === "script" || style === "courgette";
}

export const DEFAULT_SETTINGS: TypesetSettings = typesetSchema.parse({});

export const typesetSettings = defineSettings({
  id: "typeset",
  scope: "host",
  version: 1,
  schema: typesetSchema,
});

export const settingsWatch = defineSubscription({
  name: "typeset.watch",
  input: z.object({}),
  event: z.discriminatedUnion("status", [
    z.object({ status: z.literal("ready"), values: typesetSchema, revision: z.string() }),
    z.object({ status: z.literal("invalid"), error: z.string(), revision: z.string() }),
  ]),
});
