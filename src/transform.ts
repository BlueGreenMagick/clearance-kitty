import type {
  RawAppProtection,
  RawClearanceKitConfig,
  RawFAAPolicy,
  RawGlobalAllowlistEntry,
  RawJailRule,
} from "./internal-types.js";
import type { ClearanceKitConfig, FileRule } from "./types.js";
import { logger } from "./logger.js";
import { deterministicUUID } from "./utils.js";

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
    const hasSigningId = entry.signingId !== undefined && entry.signingId !== "";
    const hasProcessPath = entry.processPath !== undefined && entry.processPath !== "";
    const hasTeamId = entry.teamId !== undefined && entry.teamId !== "";

    if (!hasSigningId && !hasProcessPath) {
      logger.warn(
        "GlobalAllowlist entry has neither SigningID nor ProcessPath — entry will have no effect",
      );
    }
    if (entry.platformBinary && hasTeamId) {
      logger.warn(
        `GlobalAllowlist entry (${entry.signingId ?? entry.processPath}) has PlatformBinary=true but TeamID is set — TeamID should be empty for platform binaries`,
      );
    }

    const obj: Record<string, unknown> = {
      SigningID: entry.signingId,
      TeamID: entry.teamId,
    };
    if (entry.platformBinary !== undefined) {
      obj.PlatformBinary = entry.platformBinary;
    }
    if (entry.processPath !== undefined) {
      obj.ProcessPath = entry.processPath;
    }
    const id = deterministicUUID(obj);
    const raw: RawGlobalAllowlistEntry = {
      ID: id,
      SigningID: entry.signingId,
      TeamID: entry.teamId,
    };
    if (entry.platformBinary !== undefined) {
      raw.PlatformBinary = entry.platformBinary;
    }
    if (entry.processPath !== undefined) {
      raw.ProcessPath = entry.processPath;
    }
    globalAllowlist.push(raw);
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
