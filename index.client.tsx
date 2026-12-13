import type { PluginClientContext } from "@getpaseo/plugin/client";
import { settingsWatch } from "./shared/settings";
import { TypesetSettingsPage } from "./client/settings-page";
import { applyTypeset, removeTypeset } from "./client/stylesheet";

export default function contribute(client: PluginClientContext) {
  const report = (error: unknown) => console.warn("Typeset: could not sync reading settings", error);
  const stop = client.subscribe(settingsWatch, {}, state => {
    if (state.status === "ready") applyTypeset(state.values);
    else report(state.error);
  }, { onClosed: ({ error }) => { if (error) report(error); } });
  void stop.ready.catch(report);

  const removeSettings = client.addSettingsScreen({
    id: "typeset",
    title: "Typeset",
    icon: "Type",
    Component: TypesetSettingsPage,
  });

  return () => {
    stop();
    removeSettings();
    removeTypeset();
  };
}
