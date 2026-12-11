import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("./settings-migrate.ts", import.meta.url));

const SETTINGS = `## Settings

<!-- oxfmt-ignore -->
| Key | Values | Default | What it does |
| --- | --- | --- | --- |
| \`plan.questionsPerRound\` | \`1\`, \`2\`, \`4\`, \`5\` | 3 | Asks. |
| \`pr.state\` | \`ready\` | draft | Opens. |
`;

const ROWS = [
  "| 1 | `plan.questionsPerRound` | added values | `5` | | | Five. |",
  "| 2 | `pr.gone` | removed | `ask`, `on` | ask | ask | Gone. |",
  "| 2 | `research.artifact` | removed | `false`, `true` | false | false | |",
];

const FILE_LIST_ROW = "| 2 | `diff.fileList` | removed | `flat`, `tree` | flat | tree | Tree. |";

function catalog(rows: string[], extraSettings = ""): string {
  return `${SETTINGS}${extraSettings}
## Migrations

<!-- oxfmt-ignore -->
| Version | Key | Change | Values | Default | Behaves as | Note |
| --- | --- | --- | --- | --- | --- | --- |
${rows.map((row) => `${row}\n`).join("")}`;
}

const tempDirs: string[] = [];

function tempDir(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "graft-migrate-test-")));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function target(markdown = catalog(ROWS)): string {
  const dir = tempDir();
  mkdirSync(join(dir, "skills"));
  writeFileSync(join(dir, "skills", "settings-catalog.md"), markdown);
  return dir;
}

function settingsFile(content: object | string): string {
  const path = join(tempDir(), "graft-settings.json");
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content, null, 2));
  return path;
}

function run(args: string[], home?: string) {
  const env = home === undefined ? process.env : { ...process.env, HOME: home, USERPROFILE: home };
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env });
  return {
    status: result.status,
    stderr: result.stderr,
    reports: result.stdout === "" ? undefined : JSON.parse(result.stdout),
  };
}

const read = (path: string) => readFileSync(path, "utf8");

describe("settings-migrate.ts", () => {
  it("gives a notice for added values and no-change for removed keys the file does not set, with each Note", () => {
    const file = settingsFile({ pr: { state: "ready" } });
    const { status, reports } = run([target(), file]);

    expect(status).toBe(0);
    expect(reports).toEqual([
      {
        file,
        version: 0,
        currentVersion: 2,
        status: "behind",
        rows: [
          {
            version: 1,
            key: "plan.questionsPerRound",
            change: "added values",
            values: ["5"],
            note: "Five.",
          },
          {
            version: 2,
            key: "pr.gone",
            change: "removed",
            outcome: "no-change",
            behavesAs: "ask",
            note: "Gone.",
          },
          {
            version: 2,
            key: "research.artifact",
            change: "removed",
            outcome: "no-change",
            behavesAs: "false",
            note: "",
          },
        ],
      },
    ]);
  });

  it("reports a change for a removed key set only under a path scope", () => {
    const file = settingsFile({ "~/work/*": { overrides: { pr: { gone: "on" } } } });
    const { reports } = run([target(), file]);

    expect(reports[0].rows[1]).toEqual({
      version: 2,
      key: "pr.gone",
      change: "removed",
      outcome: "change",
      behavesAs: "ask",
      note: "Gone.",
      differs: [{ where: "~/work/*", value: "on" }],
    });
  });

  it("reports a change when the defaults match and a scope differs", () => {
    const file = settingsFile({
      pr: { gone: "ask" },
      "/a": { overrides: { pr: { gone: "ask" } } },
      "/b": { overrides: { pr: { gone: "on" } } },
    });
    const { reports } = run([target(), file]);

    expect(reports[0].rows[1]).toMatchObject({
      outcome: "change",
      differs: [{ where: "/b", value: "on" }],
    });
  });

  it("skips a removed key that is back in the target's catalog", () => {
    const readded = "| `pr.gone` | `on` | ask | Re-added by a mod. |\n";
    const file = settingsFile({ pr: { gone: "on" } });
    const dir = target(catalog(ROWS, readded));
    const { reports } = run([dir, file]);

    expect(reports[0].rows[1]).toEqual({
      version: 2,
      key: "pr.gone",
      change: "removed",
      outcome: "skipped",
      behavesAs: "ask",
      note: "Gone.",
    });
    expect(run([dir, "--write", file]).status).toBe(0);
    expect(JSON.parse(read(file))).toEqual({
      graft: { settingsVersion: 2 },
      pr: { gone: "on" },
    });
  });

  it("ignores and reports a --drop key that is back in the target's catalog", () => {
    const readded = "| `pr.gone` | `on` | ask | Re-added by a mod. |\n";
    const file = settingsFile({ pr: { gone: "on" }, "/a": { overrides: { pr: { gone: "on" } } } });
    const { status, reports } = run([
      target(catalog(ROWS, readded)),
      "--write",
      "--drop",
      "pr.gone",
      file,
    ]);

    expect(status).toBe(0);
    expect(reports[0]).toMatchObject({ written: true, ignoredDrops: ["pr.gone"] });
    expect(JSON.parse(read(file))).toEqual({
      graft: { settingsVersion: 2 },
      pr: { gone: "on" },
      "/a": { overrides: { pr: { gone: "on" } } },
    });
  });

  it("compares a stored boolean as a string", () => {
    const file = settingsFile({
      research: { artifact: false },
      "/a": { overrides: { research: { artifact: true } } },
    });
    const { reports } = run([target(), file]);

    expect(reports[0].rows[2]).toMatchObject({
      outcome: "change",
      differs: [{ where: "/a", value: "true" }],
    });
  });

  it("counts a value the row does not allow as unset", () => {
    const file = settingsFile({ pr: { gone: "sideways" }, research: { artifact: 1 } });
    const { reports } = run([target(), file]);

    expect(reports[0].rows.slice(1).map((row: { outcome: string }) => row.outcome)).toEqual([
      "no-change",
      "no-change",
    ]);
  });

  it("reports and skips an unknown Change kind", () => {
    const file = settingsFile({});
    const { status, reports } = run([
      target(catalog([...ROWS, "| 3 | `pr.state` | renamed | `pr.status` | | | Renamed. |"])),
      file,
    ]);

    expect(status).toBe(0);
    expect(reports[0]).toMatchObject({ currentVersion: 3, status: "behind" });
    expect(reports[0].rows[3]).toEqual({
      version: 3,
      key: "pr.state",
      change: "renamed",
      outcome: "unknown",
      note: "Renamed.",
    });
  });

  it("reports a malformed version and leaves the file alone", () => {
    const text = '{"graft": {"settingsVersion": "1"}, "pr": {"gone": "ask"}}';
    const file = settingsFile(text);
    const { status, reports } = run([target(), "--write", file]);

    expect(status).toBe(0);
    expect(reports).toEqual([
      {
        file,
        status: "malformed",
        currentVersion: 2,
        error: expect.stringContaining("settingsVersion"),
        rows: [],
        written: false,
      },
    ]);
    expect(read(file)).toBe(text);
  });

  it("reports a newer file and leaves it alone", () => {
    const text = '{"graft": {"settingsVersion": 9}, "pr": {"gone": "ask"}}';
    const file = settingsFile(text);
    const { reports } = run([target(), "--write", file]);

    expect(reports[0]).toMatchObject({ status: "newer", version: 9, written: false });
    expect(read(file)).toBe(text);
  });

  it("writes nothing for a file already at the current version", () => {
    const text = '{"graft":{"settingsVersion":2},"pr":{"gone":"ask"}}';
    const file = settingsFile(text);
    const { status, reports } = run([target(), "--write", file]);

    expect(status).toBe(0);
    expect(reports[0]).toMatchObject({ status: "current", version: 2, rows: [], written: false });
    expect(read(file)).toBe(text);
  });

  it("refuses to write while a change is unresolved, and writes no file", () => {
    const changed = settingsFile({ pr: { gone: "on" } });
    const clean = settingsFile({ pr: { gone: "ask" } });
    const before = [read(changed), read(clean)];
    const { status, stderr, reports } = run([target(), "--write", changed, clean]);

    expect(status).not.toBe(0);
    expect(stderr).toContain(`pr.gone in ${changed}`);
    expect(reports).toHaveLength(2);
    expect([read(changed), read(clean)]).toEqual(before);
  });

  it("drops no-change and --drop keys from defaults and every scope, keeping the rest in order", () => {
    const file = settingsFile({
      plan: { questionsPerRound: "5" },
      pr: { gone: "on", state: "ready" },
      "/a": { note: "kept", overrides: { pr: { gone: "on" }, research: { artifact: "false" } } },
      "/b": { overrides: { plan: { questionsPerRound: "1" } } },
      research: { artifact: "false" },
    });
    const { status, reports } = run([target(), "--write", "--drop", "pr.gone", file]);

    expect(status).toBe(0);
    expect(reports[0].written).toBe(true);
    expect(read(file)).toBe(
      `${JSON.stringify(
        {
          graft: { settingsVersion: 2 },
          plan: { questionsPerRound: "5" },
          pr: { state: "ready" },
          "/a": { note: "kept", overrides: {} },
          "/b": { overrides: { plan: { questionsPerRound: "1" } } },
        },
        null,
        2,
      )}\n`,
    );
  });

  it("updates an existing graft entry in place", () => {
    const file = settingsFile({
      pr: { state: "ready" },
      graft: { settingsVersion: 1, other: "x" },
    });
    run([target(), "--write", file]);

    expect(Object.entries(JSON.parse(read(file)))).toEqual([
      ["pr", { state: "ready" }],
      ["graft", { settingsVersion: 2, other: "x" }],
    ]);
  });

  it("only applies rows above the file's version", () => {
    const file = settingsFile({ graft: { settingsVersion: 1 } });
    const { reports } = run([target(), file]);

    expect(reports[0].rows.map((row: { version: number }) => row.version)).toEqual([2, 2]);
  });

  it("adds the existing project files for --project and skips missing files", () => {
    const project = tempDir();
    mkdirSync(join(project, ".claude"));
    writeFileSync(join(project, ".claude", "graft-settings.local.json"), "{}");
    const { status, reports } = run([
      target(),
      "--project",
      project,
      join(project, "missing.json"),
    ]);

    expect(status).toBe(0);
    expect(reports.map((report: { file: string }) => report.file)).toEqual([
      `${project.replaceAll("\\", "/")}/.claude/graft-settings.local.json`,
    ]);
  });

  it("reports a missing --user file at version 0 with unset keys at their Default, and --write creates it", () => {
    const file = join(tempDir(), "graft-settings.json");
    const dir = target(catalog([...ROWS, FILE_LIST_ROW]));
    const { status, reports } = run([dir, "--user", file]);

    expect(status).toBe(0);
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ file, version: 0, currentVersion: 2, status: "behind" });
    expect(reports[0].rows.slice(1)).toEqual([
      {
        version: 2,
        key: "pr.gone",
        change: "removed",
        outcome: "no-change",
        behavesAs: "ask",
        note: "Gone.",
      },
      {
        version: 2,
        key: "research.artifact",
        change: "removed",
        outcome: "no-change",
        behavesAs: "false",
        note: "",
      },
      {
        version: 2,
        key: "diff.fileList",
        change: "removed",
        outcome: "change",
        behavesAs: "tree",
        note: "Tree.",
        differs: [{ where: "Defaults", value: "flat", isUnset: true }],
      },
    ]);

    expect(run([dir, "--user", file, "--write"]).status).not.toBe(0);
    const written = run([dir, "--user", file, "--write", "--drop", "diff.fileList"]);
    expect(written.status).toBe(0);
    expect(written.reports[0].written).toBe(true);
    expect(read(file)).toBe(`${JSON.stringify({ graft: { settingsVersion: 2 } }, null, 2)}\n`);
  });

  it("counts a key the --user file leaves unset as its Default, and a scope as inheriting it", () => {
    const dir = target(catalog([...ROWS, FILE_LIST_ROW]));
    const unset = settingsFile({ "/a": { overrides: { diff: { fileList: "tree" } } } });
    const set = settingsFile({ diff: { fileList: "tree" } });

    expect(run([dir, "--user", unset]).reports[0].rows[3]).toMatchObject({
      outcome: "change",
      differs: [{ where: "Defaults", value: "flat", isUnset: true }],
    });
    expect(run([dir, "--user", set]).reports[0].rows[3]).toMatchObject({ outcome: "no-change" });
  });

  it("classifies a positional ~/.my-graft/graft-settings.json as the user file, and skips it when missing", () => {
    const home = tempDir();
    const file = join(home, ".my-graft", "graft-settings.json");
    const dir = target(catalog([...ROWS, FILE_LIST_ROW]));

    expect(run([dir, "--write", file], home).reports).toEqual([]);
    expect(existsSync(file)).toBe(false);

    mkdirSync(join(home, ".my-graft"));
    writeFileSync(file, "{}");
    const { reports } = run(
      [dir, join(home, ".my-graft", "..", ".my-graft", "graft-settings.json")],
      home,
    );

    expect(reports[0].rows[3]).toMatchObject({
      outcome: "change",
      differs: [{ where: "Defaults", value: "flat", isUnset: true }],
    });
    expect(run([dir, "--write", file], home).status).not.toBe(0);
    expect(read(file)).toBe("{}");
  });

  it("does not report a key a project file leaves unset", () => {
    const project = tempDir();
    mkdirSync(join(project, ".claude"));
    writeFileSync(join(project, ".claude", "graft-settings.json"), "{}");
    const { reports } = run([target(catalog([...ROWS, FILE_LIST_ROW])), "--project", project]);

    expect(reports[0].rows[3]).toMatchObject({ key: "diff.fileList", outcome: "no-change" });
  });

  it("refuses a target whose migration guide does not parse", () => {
    const { status, stderr } = run([target(SETTINGS), settingsFile({})]);

    expect(status).not.toBe(0);
    expect(stderr).toContain("migration guide does not parse");
  });
});
