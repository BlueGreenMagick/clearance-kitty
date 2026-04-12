import { createHash } from "node:crypto";
import type {
  RawAppProtection,
  RawClearanceKitConfig,
  RawFAAPolicy,
  RawGlobalAllowlistEntry,
  RawJailRule,
} from "./internal-types.js";
import type { ClearanceKitConfig, FileRule } from "./types.js";

function deterministicUUID(obj: Record<string, unknown>): string {
  const sortedKeys = Object.keys(obj).sort();
  const stable: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    stable[key] = obj[key];
  }

  const hash = createHash("sha256").update(JSON.stringify(stable)).digest();

  // Copy first 16 bytes to avoid mutating Node's pooled buffer
  const bytes = Uint8Array.prototype.slice.call(hash, 0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80; // version 8 (custom)
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx

  const hex = Buffer.from(bytes).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function fileRuleToRawPolicies(rule: FileRule): RawFAAPolicy[] {
  return rule.paths.map((path) => {
    const obj: Record<string, unknown> = {
      ProtectedPathPrefix: path,
      AllowedSignatures: rule.signatures,
    };
    if (rule.ancestorSignatures && rule.ancestorSignatures.length > 0) {
      obj.AllowedAncestorSignatures = rule.ancestorSignatures;
    }
    if (rule.processPaths && rule.processPaths.length > 0) {
      obj.AllowedProcessPaths = rule.processPaths;
    }
    if (rule.ancestorProcessPaths && rule.ancestorProcessPaths.length > 0) {
      obj.AllowedAncestorProcessPaths = rule.ancestorProcessPaths;
    }
    if (rule.enforceOnWriteOnly !== undefined) {
      obj.EnforceOnWriteOnly = rule.enforceOnWriteOnly;
    }

    const id = deterministicUUID(obj);
    return { ID: id, ...obj } as RawFAAPolicy;
  });
}

export function transformConfig(config: ClearanceKitConfig): RawClearanceKitConfig {
  const faaPolicyMap = new Map<string, RawFAAPolicy>();
  const appProtections: RawAppProtection[] = [];
  const jailRules: RawJailRule[] = [];
  const globalAllowlist: RawGlobalAllowlistEntry[] = [];

  // Standalone fileRules
  for (const rule of config.fileRules ?? []) {
    for (const raw of fileRuleToRawPolicies(rule)) {
      faaPolicyMap.set(raw.ID, raw);
    }
  }

  // appProtections
  for (const protection of config.appProtections ?? []) {
    const ruleIds: string[] = [];

    for (const rule of protection.fileRules) {
      for (const raw of fileRuleToRawPolicies(rule)) {
        faaPolicyMap.set(raw.ID, raw);
        ruleIds.push(raw.ID);
      }
    }

    const appObj: Record<string, unknown> = {
      AppName: protection.appName,
      RuleIDs: ruleIds,
    };
    if (protection.bundleId) {
      appObj.BundleID = protection.bundleId;
    }

    const id = deterministicUUID(appObj);
    appProtections.push({
      ID: id,
      AppName: protection.appName,
      BundleID: protection.bundleId,
      RuleIDs: ruleIds,
    });
  }

  // jailRules
  for (const rule of config.jailRules ?? []) {
    const obj: Record<string, unknown> = {
      Name: rule.name,
      JailedSignature: rule.signature,
    };
    if (rule.paths && rule.paths.length > 0) {
      obj.AllowedPathPrefixes = rule.paths;
    }
    const id = deterministicUUID(obj);
    jailRules.push({
      ID: id,
      Name: rule.name,
      JailedSignature: rule.signature,
      AllowedPathPrefixes: rule.paths,
    });
  }

  // globalAllowlist
  for (const entry of config.globalAllowlist ?? []) {
    const obj = { SigningID: entry.signingId, TeamID: entry.teamId };
    const id = deterministicUUID(obj);
    globalAllowlist.push({ ID: id, SigningID: entry.signingId, TeamID: entry.teamId });
  }

  const result: RawClearanceKitConfig = {};

  if (faaPolicyMap.size > 0) {
    result.FAAPolicy = Array.from(faaPolicyMap.values());
  }
  if (appProtections.length > 0) {
    result.AppProtections = appProtections;
  }
  if (jailRules.length > 0) {
    result.JailRules = jailRules;
  }
  if (globalAllowlist.length > 0) {
    result.GlobalAllowlist = globalAllowlist;
  }

  return result;
}
