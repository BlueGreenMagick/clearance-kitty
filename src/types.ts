import type { PlistData } from "./plist.js";

/** Options controlling generated output. */
export interface GenerationOptions {
  /** Output path for the generated plist. */
  outFile?: string;
}

/** A file access authorization rule. */
export interface FileRule {
  paths: string[];
  signatures?: string[];
  ancestorSignatures?: string[];
  // AllowedProcessPaths
  processPaths?: string[];
  // AllowedAncestorProcessPaths
  ancestorProcessPaths?: string[];
  /**
   * default: false
   *
   * When true, the rule only fires for write operations (rename, unlink, create, truncate)
   */
  enforceOnWriteOnly?: boolean;
}

/** A named grouping of FAAPolicy rules shown in the clearancekit GUI under "App Protections → Managed". */
export interface AppProtection {
  /** Display name shown in the GUI. */
  appName: string;
  /** Application bundle identifier, used to look up the app icon. */
  bundleId?: string;
  /** UUIDs of FAAPolicy rules (from `FAAPolicy`) that belong to this protection. */
  fileRules: FileRule[];
}

/** A process jail rule delivered by MDM. */
export interface JailRule {
  /** Display name shown in the GUI under "Jail → Managed Jail Rules". */
  name: string;
  /**
   * The process to jail in "teamID:signingID" format.
   * Wildcards are not supported — specify an exact signing ID.
   * Use `"apple"` as teamID for Apple platform binaries.
   */
  signature: string;
  /**
   * Path patterns the jailed process may access.
   * Supports `*` (one component), `**` (everything at or below), and `***` (within a component).
   * Omit or leave empty to deny all file access.
   */
  paths?: string[];
}

/**
 * A global allowlist entry permitting a process to bypass FAAPolicy rules.
 * If `platformBinary` is `true`, `teamId` should be empty
 */
export interface GlobalAllowlistEntry {
  signingId?: string;
  processPath?: string;
  /** default: "" */
  teamId?: string;
  /** default: false */
  platformBinary?: boolean;
}

/** Top-level clearance-kitty configuration. */
export interface ClearanceKitConfig {
  /** Output path for the generated plist. Defaults to `"clearance-kit.mobileconfig"`. */
  outFile?: string;
  /** Profile description. Defaults to `"ClearanceKit managed policy"`. */
  description?: string;
  /** Organization name for the profile. */
  organization?: string;
  /** Profile display name. Defaults to `"ClearanceKit Managed Policy"`. */
  displayName?: string;

  fileRules?: FileRule[];
  appProtections?: AppProtection[];
  jailRules?: JailRule[];
  globalAllowlist?: GlobalAllowlistEntry[];
}

/** Explicit wrapper for plist `<data>` values. */
export type { PlistData };
