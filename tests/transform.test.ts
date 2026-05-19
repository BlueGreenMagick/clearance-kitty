import { afterEach, beforeEach, expect, it } from "vitest";
import { setLogger } from "../src/logger.js";
import { transformConfig } from "../src/transform.js";

beforeEach(() => {
  setLogger({ warn: () => {} });
});

afterEach(() => {
  setLogger(console);
});

it("includes PlatformBinary in GlobalAllowlist entry", () => {
  const result = transformConfig({
    globalAllowlist: [{ signingId: "com.apple.sudo", platformBinary: true }],
  });
  const entry = result.GlobalAllowlist?.[0];
  expect(entry?.PlatformBinary).toBe(true);
  expect(entry?.TeamID).toBeUndefined();
});

it("includes ProcessPath in GlobalAllowlist entry", () => {
  const result = transformConfig({
    globalAllowlist: [{ processPath: "/usr/bin/ssh", platformBinary: true }],
  });
  const entry = result.GlobalAllowlist?.[0];
  expect(entry?.ProcessPath).toBe("/usr/bin/ssh");
  expect(entry?.SigningID).toBeUndefined();
});

it("omits PlatformBinary when not set", () => {
  const result = transformConfig({
    globalAllowlist: [{ signingId: "com.example.app", teamId: "TEAMID123" }],
  });
  const entry = result.GlobalAllowlist?.[0];
  expect(entry?.PlatformBinary).toBeUndefined();
});
