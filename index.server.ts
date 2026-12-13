import type { PluginServerContext } from "@getpaseo/plugin/server";
import { settingsWatch, typesetSettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(typesetSettings);
  server.handle(settingsWatch, async (_, { push, signal }) => {
    // A save during the initial read must win over the older snapshot.
    let changed = false;
    const stop = settings.subscribe(state => {
      changed = true;
      return push(state);
    });
    try {
      const initial = await settings.read();
      if (!changed && !signal.aborted) await push(initial);
      if (!signal.aborted) await new Promise<void>(resolve => {
        signal.addEventListener("abort", () => resolve(), { once: true });
      });
    } finally {
      stop();
    }
  });
  return () => {};
}
