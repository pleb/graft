import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { versionNumber } from "../features/version-lib.ts";
import { parseCatalog } from "./settings-catalog.ts";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const UPGRADE = read("../agent-upgrade.md");

// Removes fenced blocks, whose `#` lines are not headings.
const headings = (markdown: string) =>
  markdown
    .replace(/^```[\s\S]*?^```$/gm, "")
    .split("\n")
    .filter((line) => /^#{1,6} /.test(line));

describe("agent-upgrade.md", () => {
  it("names one numbered version in its first line", () => {
    const [, version] = /^# Upgrade to (\S+)$/.exec(UPGRADE.split("\n")[0]!) ?? [];

    expect(version).toBe("v1");
    expect(versionNumber(version!)).toBeGreaterThan(0);
    expect(headings(UPGRADE).filter((heading) => heading.startsWith("# "))).toHaveLength(1);
  });

  it("has the sections an upgrade follows, in order", () => {
    expect(headings(UPGRADE).filter((heading) => heading.startsWith("## "))).toEqual([
      "## What changes",
      "## Before you start",
      "## Upgrade",
      "## Settings",
      "## Publish",
      "## Undo",
      "## Report",
    ]);
  });

  it("tells the user about each setting v1 removed", () => {
    const changes = UPGRADE.slice(
      UPGRADE.indexOf("\n## What changes\n"),
      UPGRADE.indexOf("\n## Before you start\n"),
    );
    const removed = [...changes.matchAll(/^\| `([a-z]+\.[A-Za-z]+)` \|/gm)].map(
      (match) => match[1],
    );
    const catalog = parseCatalog(read("./settings-catalog.md"));

    expect(removed).toEqual([
      "pr.mode",
      "orchestrate.agentDoesManualChecks",
      "orchestrate.manualChecks",
      "plan.manualChecksQuestion",
      "diff.fileList",
    ]);
    expect(catalog.isParsed && catalog.settings.filter(({ key }) => removed.includes(key))).toEqual(
      [],
    );
  });

  it("refers only to headings that exist in it or in the files it names", () => {
    const known = new Set([
      ...headings(UPGRADE),
      ...headings(read("./modify/SKILL.md")),
      ...headings(read("../interstock.md")),
      ...headings(read("../README.md")),
    ]);
    const named = [...UPGRADE.matchAll(/`(#{2,3} [^`.]+)`/g)].map((match) => match[1]!);

    expect(named.filter((heading) => !known.has(heading))).toEqual([]);
  });
});
