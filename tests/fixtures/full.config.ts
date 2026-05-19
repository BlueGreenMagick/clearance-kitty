import { defineConfig } from "clearance-kitty";

export default defineConfig({
  description: "Test ClearanceKit policy",
  organization: "Test Org",
  displayName: "Test ClearanceKit Managed Policy",
  fileRules: [
    {
      paths: ["/Users/*/Library/Application Support/Google"],
      signatures: ["EQHXZ8M8AV:com.google.Chrome.helper", "EQHXZ8M8AV:com.google.Chrome"],
      ancestorSignatures: ["EQHXZ8M8AV:com.google.GoogleUpdater"],
      processPaths: [],
      ancestorProcessPaths: [],
      enforceOnWriteOnly: true,
    },
  ],
  appProtections: [
    {
      appName: "Example App",
      bundleId: "com.example.app",
      fileRules: [
        {
          paths: ["/opt/ur-mum"],
          signatures: ["37KMK6XFTT:*"],
          ancestorSignatures: [],
          processPaths: [],
          ancestorProcessPaths: [],
        },
      ],
    },
  ],
  jailRules: [
    {
      name: "Example Jailed Tool",
      signature: "ABCDE12345:com.example.tool",
      paths: ["/tmp/**", "/var/log/example/**"],
    },
  ],
  globalAllowlist: [
    {
      signingId: "com.eset.oaeventd",
      teamId: "P8DQRXPVLP",
    },
    {
      signingId: "com.apple.sudo",
      platformBinary: true,
    },
    {
      processPath: "/usr/bin/ssh",
      platformBinary: true,
    },
  ],
});
