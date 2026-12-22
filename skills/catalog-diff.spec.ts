import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("./catalog-diff.ts", import.meta.url));
const CATALOG = "skills/settings-catalog.md";
const COMMON = "skills/common.md";

// Keep the developer's own git config out of the temp repos.
process.env.GIT_CONFIG_GLOBAL = "/dev/null";
process.env.GIT_CONFIG_NOSYSTEM = "1";
process.env.GIT_AUTHOR_NAME = process.env.GIT_COMMITTER_NAME = "Test";
process.env.GIT_AUTHOR_EMAIL = process.env.GIT_COMMITTER_EMAIL = "test@example.com";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function git(dir: string, ...args: string[]): string {
  const result = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout.trim();
}

const row = (key: string) => `| \`${key}\` | \`on\` | off | | Does ${key}. |`;

// The current layout: un-padded, in settings-catalog.md.
function catalog(keys: string[]): string {
  return `## Settings

<!-- oxfmt-ignore -->
| Key | Values | Default | Shown when | What it does |
| --- | --- | --- | --- | --- |
${keys.map((key) => `${row(key)}\n`).join("")}
`;
}

// The old layout: a padded table in common.md's `## Settings`.
function common(keys: string[]): string {
  return `# Common

## Settings

Get settings by running \`settings.ts\`.

| Key          | Values | Default | What it does |
| ------------ | ------ | ------- | ------------ |
${keys.map((key) => `| \`${key}\` | \`on\`   | off     | Does ${key}. |\n`).join("")}
## Ask the user

Ask.
`;
}

function repo(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "graft-catalog-diff-test-")));
  tempDirs.push(dir);
  git(dir, "init", "-q", "-b", "main");
  return dir;
}

// A commit whose tree holds exactly `files`, with the given parents.
function commit(dir: string, files: Record<string, string>, parents: string[] = []): string {
  rmSync(join(dir, "skills"), { recursive: true, force: true });
  setWorkingTree(dir, files);
  git(dir, "add", "-A");
  const tree = git(dir, "write-tree");
  return git(dir, "commit-tree", tree, ...parents.flatMap((parent) => ["-p", parent]), "-m", "c");
}

function setWorkingTree(dir: string, files: Record<string, string>): void {
  mkdirSync(join(dir, "skills"), { recursive: true });
  for (const [path, content] of Object.entries(files)) writeFileSync(join(dir, path), content);
}

function setUpstream(dir: string, oid: string, branch = "v1"): void {
  git(dir, "update-ref", `refs/remotes/upstream/${branch}`, oid);
}

function run(dir: string, oid: string, ...refs: string[]) {
  const args = ["survival", dir, oid, ...(refs.length === 0 ? ["upstream/v1"] : refs)];
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
  return {
    status: result.status,
    stderr: result.stderr,
    missing: result.status === 0 ? JSON.parse(result.stdout) : undefined,
  };
}

describe("catalog-diff.ts survival", () => {
  it("reports a clone-added key a merge into the new layout lost from the old layout", () => {
    const dir = repo();
    const base = commit(dir, { [COMMON]: common(["a.one", "b.two"]) });
    const clone = commit(dir, { [COMMON]: common(["a.one", "b.two", "c.mine"]) }, [base]);
    setUpstream(dir, commit(dir, { [CATALOG]: catalog(["a.one", "b.two"]) }, [base]));
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one", "b.two"]), [COMMON]: "# Common\n" });

    const { status, missing } = run(dir, clone);

    expect(status).toBe(0);
    expect(missing).toEqual([
      { key: "c.mine", file: COMMON, row: "| `c.mine` | `on`   | off     | Does c.mine. |" },
    ]);
  });

  it("reports a lost clone-added key but not a key upstream removed, in the new layout", () => {
    const dir = repo();
    const base = commit(dir, { [CATALOG]: catalog(["a.one", "b.two", "c.three"]) });
    const clone = commit(dir, { [CATALOG]: catalog(["a.one", "b.two", "c.three", "d.mine"]) }, [
      base,
    ]);
    setUpstream(dir, commit(dir, { [CATALOG]: catalog(["a.one", "c.three"]) }, [base]));
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one", "c.three"]) });

    const { status, missing } = run(dir, clone);

    expect(status).toBe(0);
    expect(missing).toEqual([{ key: "d.mine", file: CATALOG, row: row("d.mine") }]);
  });

  it("gives the row of a lost key whose row has no padding around its cells", () => {
    const dir = repo();
    const unpadded = "|`custom.mode`|`on`|off||Does something.|";
    const base = commit(dir, { [CATALOG]: catalog(["a.one"]) });
    const clone = commit(
      dir,
      {
        [CATALOG]: catalog(["a.one"]).replace(
          `${row("a.one")}\n`,
          `${row("a.one")}\n${unpadded}\n`,
        ),
      },
      [base],
    );
    setUpstream(dir, commit(dir, { [CATALOG]: catalog(["a.one", "e.new"]) }, [base]));
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one", "e.new"]) });

    const { status, missing } = run(dir, clone);

    expect(status).toBe(0);
    expect(missing).toEqual([{ key: "custom.mode", file: CATALOG, row: unpadded }]);
  });

  it("prints an empty list when every key survived", () => {
    const dir = repo();
    const base = commit(dir, { [CATALOG]: catalog(["a.one"]) });
    const clone = commit(dir, { [CATALOG]: catalog(["a.one", "d.mine"]) }, [base]);
    setUpstream(dir, commit(dir, { [CATALOG]: catalog(["a.one", "e.new"]) }, [base]));
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one", "d.mine", "e.new"]) });

    expect(run(dir, clone)).toEqual({ status: 0, stderr: "", missing: [] });
  });

  it("counts a key as removed by upstream only when every merge base has it", () => {
    const dir = repo();
    const root = commit(dir, { [CATALOG]: catalog(["a.one", "j.both"]) });
    const left = commit(dir, { [CATALOG]: catalog(["a.one", "j.both", "k.left"]) }, [root]);
    const right = commit(dir, { [CATALOG]: catalog(["a.one", "j.both", "r.right"]) }, [root]);
    const clone = commit(dir, { [CATALOG]: catalog(["a.one", "j.both", "k.left", "r.right"]) }, [
      left,
      right,
    ]);
    setUpstream(dir, commit(dir, { [CATALOG]: catalog(["a.one", "r.right"]) }, [right, left]));
    expect(git(dir, "merge-base", "--all", clone, "upstream/v1").split("\n")).toHaveLength(2);
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one", "r.right"]) });

    const { status, missing } = run(dir, clone);

    expect(status).toBe(0);
    expect(missing).toEqual([{ key: "k.left", file: CATALOG, row: row("k.left") }]);
  });

  it("exits non-zero naming the commit and file when a historic catalog does not parse", () => {
    const dir = repo();
    const base = commit(dir, { [CATALOG]: catalog(["a.one"]) });
    const clone = commit(dir, { [CATALOG]: "## Settings\n\nNo table.\n" }, [base]);
    setUpstream(dir, base);
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one"]) });

    const { status, stderr } = run(dir, clone);

    expect(status).toBe(1);
    expect(stderr).toContain(clone);
    expect(stderr).toContain(`the settings catalog in ${CATALOG}`);
  });

  it("exits non-zero naming common.md when an old-layout catalog does not parse", () => {
    const dir = repo();
    const clone = commit(dir, { [COMMON]: "# Common\n\n## Settings\n\nNo table.\n" });
    setUpstream(dir, clone);
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one"]) });

    const { status, stderr } = run(dir, clone);

    expect(status).toBe(1);
    expect(stderr).toContain(`the settings catalog in ${COMMON} at ${clone}`);
  });

  it("reads the working tree's catalog from common.md in the old layout", () => {
    const dir = repo();
    const base = commit(dir, { [COMMON]: common(["a.one", "b.two"]) });
    const clone = commit(dir, { [COMMON]: common(["a.one", "b.two", "c.mine"]) }, [base]);
    setUpstream(dir, commit(dir, { [COMMON]: common(["a.one"]) }, [base]), "main");
    rmSync(join(dir, "skills"), { recursive: true });
    setWorkingTree(dir, { [COMMON]: common(["a.one"]) });

    const { status, missing } = run(dir, clone, "upstream/main");

    expect(status).toBe(0);
    expect(missing).toEqual([
      { key: "c.mine", file: COMMON, row: "| `c.mine` | `on`   | off     | Does c.mine. |" },
    ]);
  });

  it("exits non-zero when the working tree has no catalog", () => {
    const dir = repo();
    const clone = commit(dir, { [CATALOG]: catalog(["a.one"]) });
    setUpstream(dir, clone);
    rmSync(join(dir, "skills"), { recursive: true });

    const neither = run(dir, clone);
    expect(neither.status).toBe(1);
    expect(neither.stderr).toContain(`has neither ${CATALOG} nor ${COMMON}`);

    setWorkingTree(dir, { [COMMON]: "# Common\n\n## Settings\n\nNo table.\n" });
    const unparsed = run(dir, clone);
    expect(unparsed.status).toBe(1);
    expect(unparsed.stderr).toContain(`does not parse (there is no ${CATALOG})`);
  });

  it("compares with the upstream ref it is given", () => {
    const dir = repo();
    const base = commit(dir, { [CATALOG]: catalog(["a.one", "b.two"]) });
    setUpstream(dir, base, "v1");
    setUpstream(dir, commit(dir, { [CATALOG]: catalog(["a.one"]) }, [base]), "next");
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one"]) });

    expect(run(dir, base, "upstream/v1").missing).toEqual([
      { key: "b.two", file: CATALOG, row: row("b.two") },
    ]);
    expect(run(dir, base, "upstream/next").missing).toEqual([]);
  });

  it("exits non-zero with its usage without exactly one upstream ref", () => {
    const dir = repo();
    const base = commit(dir, { [CATALOG]: catalog(["a.one"]) });
    setUpstream(dir, base);

    for (const refs of [[""], ["upstream/v1", "upstream/next"]]) {
      const { status, stderr } = run(dir, base, ...refs);

      expect(status).toBe(1);
      expect(stderr).toContain("survival <target> <pre-merge OID> <upstream ref>");
    }
  });

  it("exits non-zero when the upstream ref does not resolve", () => {
    const dir = repo();
    const clone = commit(dir, { [CATALOG]: catalog(["a.one"]) });
    setWorkingTree(dir, { [CATALOG]: catalog(["a.one"]) });

    const { status, stderr } = run(dir, clone);

    expect(status).toBe(1);
    expect(stderr).toContain("upstream/v1 is not a commit");
  });
});
