# Task Description

## Problem Statement
The current `defineConfig` API exposes low-level plist-style types (PascalCase keys, manual UUIDs, flat `RuleIDs` references) that are tedious to write. The goal is to replace this with a friendlier user-facing API and have the library transform it internally into the plist-compatible format.

## Current Implementation
- `types.ts` defines both user-facing and plist-internal types (they were the same thing: `RawFAAPolicy`, `AppProtection` with `RuleIDs`, `JailRule`, `GlobalAllowlistEntry`, all with optional `ID` fields).
- `generator.ts` takes `ClearanceKitConfig` and reads `config.settings: RawClearanceKitConfig` which is already in plist-ready shape, serializing it directly.
- `defineConfig` is a passthrough — no transformation happens.

The file `types.ts` has already been updated to the new user-facing API (camelCase, `FileRule.paths[]`, `AppProtection.files[]`, no IDs). The generator still expects the old plist-style `settings` field, so it is currently broken.

## Solution Overview
Introduce a transform layer (`transform.ts`) that converts the new user-facing `ClearanceKitConfig` into the old plist-ready `RawClearanceKitConfig`. The generator is updated to call this transform instead of reading `config.settings` directly.

Example user config:
```ts
defineConfig({
  appProtections: [{
    appName: "1Password",
    bundleId: "com.1password.1password",
    files: [{
      paths: ["/Users/*/Library/Group Containers/2BUA8C4S2C.com.1password/"],
      signatures: ["2BUA8C4S2C:com.1password.1password"],
      ancestorSignatures: [],
      processPaths: [],
      ancestorProcessPaths: [],
    }],
  }],
})
```

The transform expands this into a `FAAPolicy` entry with a deterministic UUID and an `AppProtections` entry referencing it by that UUID.

## Scope
### Included
- New user-facing types remain in `types.ts` (already done)
- Internal plist-style types moved to a new `internal-types.ts`
- `transform.ts`: converts `ClearanceKitConfig` → `RawClearanceKitConfig`
- Deterministic UUID generation from object content (SHA-256 hash → UUID format)
- `generator.ts` updated to call transform
- `index.ts` updated to export only user-facing types

### Excluded
- No changes to plist serialization (`plist.ts`)
- No changes to CLI (`cli.ts`)
- No new tests (unless they already exist)

# Implementation Details

## Type Signatures

### User-facing (`types.ts`) — already in place
```ts
interface FileRule {
  paths: string[];
  signatures: string[];
  ancestorSignatures: string[];
  processPaths: string[];           // AllowedProcessPaths
  ancestorProcessPaths: string[];   // AllowedAncestorProcessPaths
}

interface AppProtection {
  appName: string;
  bundleId?: string;
  files: FileRule[];   // inline rules; transform extracts them to FAAPolicy
}

interface JailRule {
  name: string;
  signature: string;
  paths?: string[];
}

interface GlobalAllowlistEntry {
  signingId: string;
  teamId: string;
}

interface ClearanceKitConfig {
  outFile?: string;
  description?: string;
  organization?: string;
  displayName?: string;
  fileRules?: FileRule[];
  appProtections?: AppProtection[];
  jailRules?: JailRule[];
  globalAllowlist?: GlobalAllowlistEntry[];
}
```

### Internal plist-style (`internal-types.ts`)
```ts
interface RawFAAPolicy {
  ID: string;
  ProtectedPathPrefix: string;
  AllowedSignatures: string[];
  AllowedAncestorSignatures?: string[];
  AllowedProcessPaths?: string[];
  AllowedAncestorProcessPaths?: string[];
}

interface RawAppProtection {
  ID: string;
  AppName: string;
  BundleID?: string;
  RuleIDs: string[];
}

interface RawJailRule {
  ID: string;
  Name: string;
  JailedSignature: string;
  AllowedPathPrefixes?: string[];
}

interface RawGlobalAllowlistEntry {
  ID: string;
  SigningID: string;
  TeamID: string;
}

interface RawClearanceKitConfig {
  FAAPolicy?: RawFAAPolicy[];
  AppProtections?: RawAppProtection[];
  JailRules?: RawJailRule[];
  GlobalAllowlist?: RawGlobalAllowlistEntry[];
  [key: string]: unknown;
}
```

## Implementation Strategy

### Deterministic UUID generation
If `process.env.TEST_CLEARANCEKITTY_UUID` is defined, return it directly (consistent with how `generator.ts` handles test UUIDs). Otherwise, use `crypto.createHash('sha256')` over a stable JSON string (keys sorted, values normalized). Format the first 16 bytes of the digest as a UUID string (`xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`). Set bits for UUID v4 variant/version fields (version nibble = `4`, variant bits = `10xx`) to produce a valid UUID. This is not a true UUID v5 (which uses SHA-1 and a namespace), but it satisfies the requirement.

### Transform logic (`transform.ts`)
```
transformConfig(config: ClearanceKitConfig): RawClearanceKitConfig
```

1. **Standalone fileRules**: For each `FileRule`, for each `path`, create a `RawFAAPolicy`:
   - `ProtectedPathPrefix = path`
   - `AllowedSignatures`, `AllowedAncestorSignatures`, `AllowedProcessPaths`, `AllowedAncestorProcessPaths` copied from the `FileRule`
   - `ID = deterministicUUID({ ProtectedPathPrefix, AllowedSignatures, ... })`

2. **appProtections**: For each `AppProtection`, for each inline `FileRule`, for each `path`:
   - Create a `RawFAAPolicy` identically to step 1 (same deduplication logic — same content = same ID)
   - Collect all generated rule IDs
   - Create `RawAppProtection`: `ID = deterministicUUID({ AppName, BundleID, RuleIDs })`, `RuleIDs = collected IDs`

3. **jailRules**: Each `JailRule` → `RawJailRule`:
   - `ID = deterministicUUID({ Name, JailedSignature, AllowedPathPrefixes })`
   - `Name`, `JailedSignature`, `AllowedPathPrefixes` mapped directly

4. **globalAllowlist**: Each `GlobalAllowlistEntry` → `RawGlobalAllowlistEntry`:
   - `ID = deterministicUUID({ SigningID, TeamID })`
   - `SigningID`, `TeamID` mapped directly

5. All `RawFAAPolicy` entries (from both `fileRules` and `appProtections`) are merged into a single `FAAPolicy` array. Deduplicate by `ID` (same rule content used in multiple places should only appear once).

### Generator update
`generator.ts`: replace `config.settings` access with `transformConfig(config)`. Remove the `settings` property dependency entirely. The rest of the generator (plist serialization) is unchanged.

## Assumptions & Edge Cases
- Duplicate `RawFAAPolicy`s (same content across `fileRules` and multiple `appProtections`) are deduplicated by their deterministic ID — only one entry in `FAAPolicy`, but referenced by multiple `AppProtections`.
- Empty arrays in `FileRule` (e.g., `ancestorSignatures: []`) are omitted from plist output (the existing `hasSerializableContent` check already handles empty arrays).
- `AppProtection.files` with zero `FileRule`s produces an `AppProtection` with empty `RuleIDs` — this is passed through as-is.
- `processPaths` / `ancestorProcessPaths` in `FileRule` map to `AllowedProcessPaths` / `AllowedAncestorProcessPaths` in `RawFAAPolicy`.
- The old `RawClearanceKitConfig` type and `settings` field on `ClearanceKitConfig` are removed from the public API; `index.ts` no longer exports them.

# Action Plan

## Step 1: Implement the transform layer and wire it up
- Create `src/internal-types.ts` with the plist-style internal types (`RawFAAPolicy`, `RawAppProtection`, `RawJailRule`, `RawGlobalAllowlistEntry`, `RawClearanceKitConfig`)
- Create `src/transform.ts` with `deterministicUUID()` and `transformConfig(config: ClearanceKitConfig): RawClearanceKitConfig`
- Update `src/generator.ts`: import `transformConfig`, call it on `config`, replace `config.settings` with the result
- Update `src/index.ts`: remove exports of `RawClearanceKitConfig`, `RawFAAPolicy` (old internal types); keep user-facing exports
- Verify with `pnpm check` and `pnpm build`
