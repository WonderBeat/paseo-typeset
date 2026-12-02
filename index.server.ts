import type { PluginServerContext } from "@getpaseo/plugin/server";
import { typesetSettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  server.registerSettings(typesetSettings);
  return () => {};
}
