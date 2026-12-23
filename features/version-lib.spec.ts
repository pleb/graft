import { describe, expect, it } from "vitest";
import { newestVersionAfter, versionNumber } from "./version-lib.ts";

describe("versionNumber", () => {
  it.each([
    ["main", 0],
    ["v1", 1],
    ["v10", 10],
  ])("reads %s as %i", (branch, number) => {
    expect(versionNumber(branch)).toBe(number);
  });

  it.each([
    "next",
    "v0",
    "v01",
    "v1-fix",
    "v1-staging",
    "V1",
    "v1.2",
    "v1\n",
    "x/v1",
    "feature",
    "",
  ])("gives %j no number", (branch) => {
    expect(versionNumber(branch)).toBeUndefined();
  });
});

describe("newestVersionAfter", () => {
  it.each([
    ["main", ["v1"], "v1"],
    ["v1", ["v1", "v2", "v10", "v9"], "v10"],
    ["v9", ["v10", "v9"], "v10"],
    ["main", ["v0", "v01", "v1-fix", "next", "main"], undefined],
    ["v2", ["v1", "v2", "next"], undefined],
    ["feature", ["v1"], undefined],
  ])("after %s in %j is %s", (branch, branches, newest) => {
    expect(newestVersionAfter(branch, branches)).toBe(newest);
  });
});
