import { type PlistObject, plistDocument } from "./plist.js";
import { transformConfig } from "./transform.js";
import type { ClearanceKitConfig } from "./types.js";
import { deterministicUUID } from "./utils.js";

export function generatePlist(config: ClearanceKitConfig): string {
  const { description, organization, displayName } = config;
  const settings = transformConfig(config);

  const INNER_VERSION = 1;
  const OUTER_VERSION = 1;
  const innerUuid = deterministicUUID(settings as Record<string, unknown>, String(INNER_VERSION));
  const outerUuid = deterministicUUID(
    { innerUuid, description, displayName, organization },
    String(OUTER_VERSION),
  );

  return plistDocument((root) => {
    root.key("PayloadContent").array((arr) => {
      arr.dict((inner) => {
        inner.key("PayloadContent").dict((payloadContent) => {
          payloadContent.key("uk.craigbass.clearancekit").dict((ckDict) => {
            ckDict.key("Forced").array((forced) => {
              forced.dict((forcedItem) => {
                forcedItem.key("mcx_preference_settings").writeValue(settings as PlistObject);
              });
            });
          });
        });

        inner
          .key("PayloadDisplayName")
          .string("clearancekit Policy")
          .key("PayloadIdentifier")
          .string("uk.craigbass.clearancekit.managed-policy.preferences")
          .key("PayloadType")
          .string("com.apple.ManagedClient.preferences")
          .key("PayloadUUID")
          .string(innerUuid)
          .key("PayloadVersion")
          .integer(INNER_VERSION);
      });
    });

    root
      .key("PayloadDescription")
      .string(description ?? "ClearanceKit managed policy")
      .key("PayloadDisplayName")
      .string(displayName ?? "ClearanceKit Managed Policy")
      .key("PayloadIdentifier")
      .string("uk.craigbass.clearancekit.managed-policy")
      .key("PayloadOrganization")
      .string(organization ?? "")
      .key("PayloadScope")
      .string("System")
      .key("PayloadType")
      .string("Configuration")
      .key("PayloadUUID")
      .string(outerUuid)
      .key("PayloadVersion")
      .integer(OUTER_VERSION);
  });
}
