import { expect, it } from "vitest";
import { PlistData, PlistReal } from "../src/index.js";
import { PlistWriter } from "../src/plist.js";

it("serializes Date values as plist dates", () => {
  const writer = new PlistWriter();
  writer.key("TestDate");
  writer.date(new Date("2026-03-31T12:34:56.000Z"));

  expect(writer.toString()).toContain("<key>TestDate</key>");
  expect(writer.toString()).toContain("<date>2026-03-31T12:34:56Z</date>");
});

it("serializes PlistReal values as plist reals", () => {
  const writer = new PlistWriter();
  writer.key("TestReal");
  writer.real(3.14);

  expect(writer.toString()).toContain("<key>TestReal</key>");
  expect(writer.toString()).toContain("<real>3.14</real>");
});

it("formats plist wrapper values via toString", () => {
  expect(`${PlistData.fromBase64("QUJD")}`).toBe("QUJD");
  expect(`${PlistReal.fromNumber(3.14)}`).toBe("3.14");
  expect(`${PlistReal.fromNumber(Number.POSITIVE_INFINITY)}`).toBe("inf");
  expect(`${PlistReal.fromNumber(Number.NEGATIVE_INFINITY)}`).toBe("-inf");
  expect(`${PlistReal.fromNumber(Number.NaN)}`).toBe("nan");
});

it("serializes special plist real values", () => {
  const writer = new PlistWriter();

  writer.real(Number.POSITIVE_INFINITY);
  writer.real(Number.NEGATIVE_INFINITY);
  writer.real(Number.NaN);

  expect(writer.toString()).toContain("<real>inf</real>");
  expect(writer.toString()).toContain("<real>-inf</real>");
  expect(writer.toString()).toContain("<real>nan</real>");
});

it("rejects non-integer plist integers with guidance", () => {
  const writer = new PlistWriter();

  try {
    writer.integer(3.6);
    throw new Error("Expected integer serialization to fail");
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("3.6");
    expect((error as Error).message).toContain("<root>");
  }
});

it("rejects non-finite plist integers", () => {
  const writer = new PlistWriter();

  expect(() => writer.integer(Number.NaN)).toThrowError();
  expect(() => writer.integer(Number.POSITIVE_INFINITY)).toThrowError();
});

it("includes the nested config path in integer serialization errors", () => {
  const writer = new PlistWriter();

  try {
    writer.key("TestItems");
    writer.array((arr) => {
      arr.dict((dict) => {
        dict.key("BadInteger");
        dict.integer(3.6);
      });
    });
    throw new Error("Expected plist generation to fail");
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("TestItems[0].BadInteger");
    expect((error as Error).message).toContain("3.6");
  }
});
