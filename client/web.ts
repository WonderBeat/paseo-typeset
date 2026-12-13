import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { createElement as element } from "react";
import { Platform } from "react-native";

export const GROUPS = ["Text", "Quotes & tables", "Conversation"] as const;
export type Group = typeof GROUPS[number];

// Mirror Markdown structure without registering sample messages in Paseo's test IDs or diagnostics.
export function LiveSample({ group, theme }: Pick<PluginSurfaceProps, "theme"> & { group: Group }) {
  if (Platform.OS !== "web") return null;
  const { foreground, foregroundMuted, surface0 } = theme.colors;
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
  const cell = (tag: "th" | "td", text: string) => element(tag, {
    style: { border: `1px solid ${foregroundMuted}`, padding: "4px 10px", textAlign: "start" },
  }, text);
  const row = (metric: string, before: string, after: string) =>
    element("tr", null, cell("td", metric), cell("td", before), cell("td", after));
  const body = sample("body");
  return element("div", { ...sample("article"), style },
    group === "Text"
      ? element("div", body,
          element("h2", { style: { margin: "0 0 8px", fontSize: 18 } }, "A faster first request"),
          element("p", null, "The index now stays in memory. Requests no longer read the entire file from disk."),
          element("p", null, "The median fell from 820 ms to 94 ms."))
      : element("div", body,
          element("blockquote", { style: { backgroundColor: surface0, padding: 8 } }, "Read once, reuse often."),
          element("table", { style: { color: foreground, width: "100%", borderCollapse: "collapse" } },
            element("thead", null, element("tr", null, cell("th", "Metric"), cell("th", "Before"), cell("th", "After"))),
            element("tbody", null,
              row("Median", "820 ms", "94 ms"),
              row("95th percentile", "1,150 ms", "126 ms"),
              row("Peak", "1,420 ms", "183 ms")))),
  );
}
