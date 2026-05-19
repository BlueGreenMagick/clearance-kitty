import { defineConfig } from "clearance-kitty";

export default defineConfig({
  globalAllowlist: [
    {
      teamId: "TEAMID123",
    },
    {
      signingId: "com.apple.sudo",
      platformBinary: true,
      teamId: "SHOULDBEEMPTY",
    },
  ],
});
