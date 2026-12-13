import type { TypesetSettings } from "../shared/settings";

export const BODY_FONTS = {
  editorial: '"Typeset Source Serif 4", Charter, Georgia, serif',
  journal: '"Typeset IBM Plex Sans", system-ui, sans-serif',
  manuscript: '"Typeset EB Garamond", Georgia, serif',
};

export const EDITIONS = [
  { value: "classic", label: "Classic", hint: "Original Paseo Typeset layout with your existing controls." },
  { value: "editorial", label: "Editorial", hint: "Source Serif 4, Fraunces headings and generous spacing." },
  { value: "journal", label: "Technical Journal", hint: "IBM Plex, compact lists and numbered sections." },
  { value: "manuscript", label: "Manuscript", hint: "EB Garamond, a Courgette opening and illuminated initials." },
] as const;

export function editionPatch(edition: TypesetSettings["edition"]): Partial<TypesetSettings> {
  const titles = { classic: "inherit", editorial: "fraunces", journal: "plex", manuscript: "manuscript" } as const;
  return {
    edition,
    chatFont: edition === "classic" ? "" : BODY_FONTS[edition],
    chatLineHeight: edition === "journal" ? "1.5" : edition === "classic" ? "default" : "1.6",
    headings: true,
    titleStyle: titles[edition],
    compactParagraphs: edition === "journal",
    dropCap: edition !== "journal",
    dropCapStyle: edition === "manuscript" ? "illuminated" : "plain",
    pullQuotes: edition !== "journal",
    financialTables: true,
    quietTools: true,
  };
}
