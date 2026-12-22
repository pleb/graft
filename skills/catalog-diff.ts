// `survival <target> <pre-merge OID> <upstream ref>` prints, as a JSON array of { key, file, row },
// each settings catalog key the pre-merge commit has, the target's working-tree catalog lacks, and
// the upstream ref did not remove. `file` is where the pre-merge commit keeps the catalog and `row` is the key's table
// row there. A commit or working tree keeps the catalog in skills/settings-catalog.md, or in skills/common.md's
// `## Settings` table before that file existed.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cells, parseCatalog } from "./settings-catalog.ts";

const USAGE = "Usage: node catalog-diff.ts survival <target> <pre-merge OID> <upstream ref>";
const CATALOG_FILES = ["skills/settings-catalog.md", "skills/common.md"];

type Missing = { key: string; file: string; row: string };

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function git(target: string, args: string[]): { isOk: boolean; stdout: string; stderr: string } {
  const result = spawnSync("git", ["-C", target, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });

  return { isOk: result.status === 0, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function commit(target: string, revision: string): string {
  const ran = git(target, ["rev-parse", "--verify", "--quiet", `${revision}^{commit}`]);
  if (!ran.isOk) {
    fail(`${revision} is not a commit in ${target}`);
  }

  return ran.stdout.trim();
}

function catalogAt(
  target: string,
  oid: string,
  name: string,
): { keys: Set<string>; file: string; markdown: string } {
  const at = name === oid ? oid : `${name} (${oid})`;
  const file = CATALOG_FILES.find((path) => git(target, ["cat-file", "-e", `${oid}:${path}`]).isOk);
  if (file === undefined) {
    fail(`${at} has neither ${CATALOG_FILES.join(" nor ")}`);
  }
  const shown = git(target, ["show", `${oid}:${file}`]);
  if (!shown.isOk) {
    fail(`cannot read ${file} at ${at}: ${shown.stderr.trim()}`);
  }
  const catalog = parseCatalog(shown.stdout);
  if (!catalog.isParsed) {
    fail(`the settings catalog in ${file} at ${at} does not parse: ${catalog.error}`);
  }

  return { keys: new Set(catalog.settings.map(({ key }) => key)), file, markdown: shown.stdout };
}

function rowOf(markdown: string, key: string): string {
  return (
    markdown
      .split(/\r?\n/)
      .find((line) => line.trim().startsWith("|") && cells(line)[0] === `\`${key}\``)
      ?.trim() ?? ""
  );
}

async function workingTreeKeys(target: string): Promise<Set<string>> {
  const file = CATALOG_FILES.find((path) => existsSync(join(target, path)));
  if (file === undefined) {
    fail(`the working tree of ${target} has neither ${CATALOG_FILES.join(" nor ")}`);
  }
  const path = join(target, file);
  let text;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    fail(`cannot read ${path}: ${(error as Error).message}`);
  }
  const catalog = parseCatalog(text);
  if (!catalog.isParsed) {
    const missing = file === CATALOG_FILES[0] ? "" : ` (there is no ${CATALOG_FILES[0]})`;
    fail(`the settings catalog in ${path} does not parse${missing}: ${catalog.error}`);
  }

  return new Set(catalog.settings.map(({ key }) => key));
}

async function survival(target: string, revision: string, upstreamRef: string): Promise<Missing[]> {
  const oid = commit(target, revision);
  const upstream = commit(target, upstreamRef);
  const workingKeys = await workingTreeKeys(target);
  const before = catalogAt(target, oid, revision);
  const lost = [...before.keys].filter((key) => !workingKeys.has(key));
  if (lost.length === 0) {
    return [];
  }

  const merged = git(target, ["merge-base", "--all", oid, upstream]);
  const bases = merged.stdout.split("\n").filter((line) => line !== "");
  const baseKeys = bases.map((base) => catalogAt(target, base, base).keys);
  const upstreamKeys = catalogAt(target, upstream, upstreamRef).keys;
  const isRemovedUpstream = (key: string) =>
    bases.length > 0 && baseKeys.every((keys) => keys.has(key)) && !upstreamKeys.has(key);

  return lost
    .filter((key) => !isRemovedUpstream(key))
    .map((key) => ({ key, file: before.file, row: rowOf(before.markdown, key) }));
}

async function main(): Promise<void> {
  const [command, target, revision, upstreamRef, ...rest] = process.argv.slice(2);
  if (command !== "survival" || !target || !revision || !upstreamRef || rest.length > 0) {
    fail(USAGE);
  }
  console.log(JSON.stringify(await survival(resolve(target), revision, upstreamRef), null, 2));
}

await main();
