export { PlistData, PlistReal } from "./plist.js";
export type {
  AppProtection,
  ClearanceKitConfig,
  FileRule,
  GlobalAllowlistEntry,
  JailRule,
} from "./types.js";

import type { ClearanceKitConfig } from "./types.js";

export function defineConfig(config: ClearanceKitConfig): ClearanceKitConfig {
  return config;
}
