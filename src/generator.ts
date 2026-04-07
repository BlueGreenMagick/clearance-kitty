import { randomUUID } from "node:crypto";
import type { ClearanceKitConfig } from "./types.js";
import { type PlistObject, plistDocument } from "./plist.js";
import { transformConfig } from "./transform.js";

export function generatePlist(config: ClearanceKitConfig): string {
  const outerUuid = process.env.TEST_CLEARANCEKITTY_UUID ?? randomUUID();
  const innerUuid = process.env.TEST_CLEARANCEKITTY_UUID ?? randomUUID();

  const { description, organization, displayName } = config;
  const settings = transformConfig(config);

  return plistDocument((root) => {
    root.key("PayloadContent").array((arr) => {
      arr.dict((inner) => {
        inner.key("PayloadContent").dict((payloadContent) => {
          payloadContent.key("uk.craigbass.clearancekit").dict((ckDict) => {
            ckDict.key("Forced").array((forced) => {
              forced.dict((forcedItem) => {
                forcedItem.key("mcx_preference_settings").dict((prefs) => {
                  prefs.writeConfig(settings as PlistObject);
                });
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
          .integer(1);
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
      .integer(1);
  });
}
