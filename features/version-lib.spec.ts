import { describe, expect, it } from "vitest";
import { isVersion } from "./version-lib.ts";

describe("isVersion", () => {
  it.each(["next", "v1", "v2", "v10"])("takes %s", (branch) => {
    expect(isVersion(branch)).toBe(true);
  });

  it.each([
    "main",
    "v0",
    "v01",
    "v1-fix",
    "v1-staging",
    "V1",
    "v1.2",
    "nextish",
    "",
    "v1\n",
    "x/v1",
  ])("refuses %j", (branch) => {
    expect(isVersion(branch)).toBe(false);
  });
});
