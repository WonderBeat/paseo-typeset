import type { PluginClientContext } from "@getpaseo/plugin/client";
import { DEFAULT_SETTINGS, typesetSettings, typesetSettingsRpc } from "./shared/settings";
import { TypesetSettingsPage } from "./client/settings-page";
import { applyTypeset, removeTypeset } from "./client/stylesheet";

export default function contribute(client: PluginClientContext) {
  // Paint with defaults immediately, then switch to saved settings once read.
  applyTypeset(DEFAULT_SETTINGS);
  let disposed = false;
  void client
    .rpc(typesetSettingsRpc.read, {})
    .then((result) => {
      if (disposed || result.status !== "ready") return;
      const parsed = typesetSettings.schema.safeParse(result.values);
      if (parsed.success) applyTypeset(parsed.data);
    })
    .catch(() => {});

  const removeSettings = client.addSettingsScreen({
    id: "typeset",
    title: "Typeset",
    icon: "Type",
    Component: TypesetSettingsPage,
  });

  return () => {
    disposed = true;
    removeSettings();
    removeTypeset();
  };
}
