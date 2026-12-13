import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { createElement as element } from "react";
import { Platform } from "react-native";
import { Markdown } from "@getpaseo/plugin/client/ui";
import { fontCss, usedFamilies } from "./stylesheet";
import { BODY_FONTS } from "./presets";

export const GROUPS = ["Text", "Quotes & tables", "Conversation"] as const;
export type Group = typeof GROUPS[number];

const samples = {
  Text: `## A faster first request

The index now stays in memory. Requests no longer read the entire file from disk.

The median fell from **820 ms** to **94 ms**. Even the busiest requests now finish in a fraction of a second.`,
  "Quotes & tables": `> Read once, reuse often.

| Metric | Before | After |
| --- | ---: | ---: |
| Median | 820 ms | 94 ms |
| 95th percentile | 1,150 ms | 126 ms |
| Peak | 1,420 ms | 183 ms |`,
};

const specimenTitles = {
  editorial: "Typeset Fraunces",
  journal: "Typeset IBM Plex Serif",
  manuscript: "Typeset Courgette",
};

export function SpecimenFonts() {
  if (Platform.OS !== "web") return null;
  const stacks = [...Object.values(BODY_FONTS), ...Object.values(specimenTitles)];
  return element("style", null, fontCss(usedFamilies(stacks.join(","))));
}

export function Specimen({ edition, color }: { edition: keyof typeof specimenTitles; color: string }) {
  if (Platform.OS !== "web") return null;
  return element("div", { style: { display: "grid", gap: 6, color } },
    element("span", { style: { fontFamily: specimenTitles[edition], fontSize: 21,
      fontWeight: edition === "manuscript" ? 400 : 700 } }, "First light"),
    element("span", { style: { fontFamily: BODY_FONTS[edition], fontSize: 15, lineHeight: 1.4 } },
      "The city wakes before the sun."));
}
export function LiveSample({ group, theme }: Pick<PluginSurfaceProps, "theme"> & { group: Group }) {
  if (Platform.OS !== "web") return null;
  const { foreground, surface0 } = theme.colors;
  const sample = (role: string) => ({ "data-typeset-sample": role });
  const style = { color: foreground, fontSize: 14, lineHeight: 1.5, padding: 16, overflowWrap: "anywhere" } as const;
  if (group === "Conversation") {
    return element("div", { style: { ...style, display: "grid", gap: 12 } },
      element("div", { ...sample("user"), style: { justifySelf: "end" } },
        element("span", { style: { backgroundColor: surface0, borderRadius: 12, padding: "5px 10px" } },
          "How much faster is it?")),
      element("div", sample("tools"), element("span", null, "Read 3 files · Ran benchmarks")),
      element("div", null, "The index now loads in 94 ms."),
      element("div", sample("footer"), element("span", null, "12:42 · 8s · 1,240 tokens")),
    );
  }
  return element("div", { ...sample("article"), style }, element(Markdown, { children: samples[group] }));
}
