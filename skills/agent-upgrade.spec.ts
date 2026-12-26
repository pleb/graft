import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { versionNumber } from "../features/version-lib.ts";
import { parseCatalog } from "./settings-catalog.ts";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const UPGRADE = read("../agent-upgrade.md");

// `#` lines in fenced blocks are not headings.
const headings = (markdown: string) =>
  markdown
    .replace(/^```[\s\S]*?^```$/gm, "")
    .split("\n")
    .filter((line) => /^#{1,6} /.test(line));

const section = (from: string, to: string) =>
  UPGRADE.slice(UPGRADE.indexOf(`\n${from}\n`), UPGRADE.indexOf(`\n${to}\n`));

// The setting in the first column of each table row.
const settingsIn = (markdown: string) =>
  [...markdown.matchAll(/^\| `([a-z]+\.[A-Za-z]+)` \|/gm)].map((match) => match[1]!);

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

  it("has the steps other files and resumed runs go to", () => {
    expect(headings(UPGRADE).filter((heading) => heading.startsWith("### "))).toEqual([
      "### Look for an interrupted upgrade",
      "### Change branch",
      "### Check main",
      "### Pick up earlier work",
      "### Newer changes on main",
      "### Switch to a branch",
      "### List",
      "### Choose",
      "### Start",
      "### Rebuild",
      "### Review",
      "### Stop",
      "### Raise a PR",
      "### Finish an interstock",
      "### Make v1 the default",
    ]);
  });

  it("covers a move to next and a move to v1", () => {
    const changes = section("## What changes", "## Before you start");

    expect(changes).toContain("moving to `next`");
    expect(changes).toContain("moving to `v1`");
    expect(UPGRADE).toContain('graft.pending "upgrade main <to>"');
    // A fixed destination here would send a clone moving to the other one to the wrong branch.
    expect(UPGRADE).not.toMatch(/"(upgrade|waiting) \S+ (next|v1)"/);
  });

  it("tells the user about each setting v1 removed", () => {
    const removed = settingsIn(section("## What changes", "## Before you start"));
    const catalog = parseCatalog(read("./settings-catalog.md"));

    expect(removed).toEqual([
      "pr.mode",
      "orchestrate.agentDoesManualChecks",
      "orchestrate.manualChecks",
      "plan.manualChecksQuestion",
      "diff.fileList",
      "orchestrate.finishedPlan",
    ]);
    expect(settingsIn(section("## Settings", "## Publish")).sort()).toEqual([...removed].sort());
    expect(catalog.isParsed && catalog.settings.filter(({ key }) => removed.includes(key))).toEqual(
      [],
    );
  });

  it("refers only to headings that exist in it or in the files it names", () => {
    const known = new Set([
      ...headings(UPGRADE),
      ...headings(read("./modify/SKILL.md")),
      ...headings(read("./update/SKILL.md")),
      ...headings(read("../interstock.md")),
      ...headings(read("../README.md")),
    ]);
    const named = [...UPGRADE.matchAll(/`(#{2,3} [^`.]+)`/g)].map((match) => match[1]!);

    expect(named.filter((heading) => !known.has(heading))).toEqual([]);
  });
});
