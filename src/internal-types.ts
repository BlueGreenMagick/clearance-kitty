export interface RawFAAPolicy {
  ID: string;
  ProtectedPathPrefix: string;
  AllowedSignatures: string[];
  AllowedAncestorSignatures?: string[];
  AllowedProcessPaths?: string[];
  AllowedAncestorProcessPaths?: string[];
}

export interface RawAppProtection {
  ID: string;
  AppName: string;
  BundleID?: string;
  RuleIDs: string[];
}

export interface RawJailRule {
  ID: string;
  Name: string;
  JailedSignature: string;
  AllowedPathPrefixes?: string[];
}

export interface RawGlobalAllowlistEntry {
  ID: string;
  SigningID: string;
  TeamID: string;
}

export interface RawClearanceKitConfig {
  FAAPolicy?: RawFAAPolicy[];
  AppProtections?: RawAppProtection[];
  JailRules?: RawJailRule[];
  GlobalAllowlist?: RawGlobalAllowlistEntry[];
  [key: string]: unknown;
}
