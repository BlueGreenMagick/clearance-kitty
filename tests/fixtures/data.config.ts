import { defineConfig } from "clearance-kitty";

// Tests fileRules-only config (no profile metadata)
export default defineConfig({
  fileRules: [
    {
      paths: ["/Users/*/Library/Application Support/Google"],
      signatures: [
        "EQHXZ8M8AV:com.google.Chrome.helper",
        "EQHXZ8M8AV:com.google.Chrome",
      ],
      ancestorSignatures: ["EQHXZ8M8AV:com.google.GoogleUpdater"],
      processPaths: [],
      ancestorProcessPaths: [],
    },
  ],
});
