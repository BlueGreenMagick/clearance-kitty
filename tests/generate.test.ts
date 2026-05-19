import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it } from "vitest";
import { generatePlist } from "../src/generator.js";
import { setLogger } from "../src/logger.js";

const fixturesDir = fileURLToPath(new URL("./fixtures", import.meta.url));

const fixtures = readdirSync(fixturesDir).filter((f) =>
  f.endsWith(".config.ts"),
);

for (const filename of fixtures) {
  const name = filename.replace(".config.ts", "");

  let warnings: string[] = [];

  beforeEach(() => {
    warnings = [];
    setLogger({ warn: (msg) => warnings.push(msg) });
  });

  afterEach(() => {
    setLogger(console);
  });

  it(name, async () => {
    const mod = await import(`./fixtures/${name}.config.ts`);
    const result = generatePlist(mod.default);

    const plistPath = fileURLToPath(
      new URL(`./fixtures/${name}.expected.plist`, import.meta.url),
    );
    await expect(result).toMatchFileSnapshot(plistPath);

    const stderrPath = fileURLToPath(
      new URL(`./fixtures/${name}.expected.stderr`, import.meta.url),
    );
    await expect(warnings.join("\n")).toMatchFileSnapshot(stderrPath);
  });
}
