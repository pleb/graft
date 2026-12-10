// Classifies settings files against the target clone's `## Migrations` table in
// skills/settings-catalog.md, and with --write applies it. Prints a JSON array with one entry per
// existing file, plus one for the --user file, which is version 0 when missing and --write creates.
// A positional path to ~/.my-graft/graft-settings.json counts as the user file.

import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { parseCatalog, parseMigrations } from "./settings-catalog.ts";
import type { CatalogSetting, Migration } from "./settings-catalog.ts";
import {
  DEFAULTS_SOURCE,
  GRAFT_KEY,
  isScopeKey,
  isValid,
  parseSettingsFile,
  projectFilePaths,
} from "./settings-lib.ts";
import type { SettingsFile } from "./settings-lib.ts";

const USAGE =
  "Usage: node settings-migrate.ts <target> [--user <file>] [--project <dir>] [--write] [--drop <key>]... [<file>...]";

const KEY = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

// `isUnset`: the user file does not set the key, so it has the row's Default.
type Setting = { where: string; value: string; isUnset?: true };

type Row =
  | { version: number; key: string; change: "added values"; values: string[]; note: string }
  | {
      version: number;
      key: string;
      change: "removed";
      outcome: "skipped" | "no-change";
      behavesAs: string;
      note: string;
    }
  | {
      version: number;
      key: string;
      change: "removed";
      outcome: "change";
      behavesAs: string;
      note: string;
      differs: Setting[];
    }
  | { version: number; key: string; change: string; outcome: "unknown"; note: string };

// `current`: at the current version, nothing to do. `behind`: `rows` apply.
// `newer`, `malformed` and `unreadable` files are left alone.
type Report = {
  file: string;
  status: "current" | "behind" | "newer" | "malformed" | "unreadable";
  version?: number;
  currentVersion: number;
  error?: string;
  rows: Row[];
  written?: boolean;
  // --drop keys back in the target's catalog, which --write leaves in place.
  ignoredDrops?: string[];
};

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function readText(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return undefined;
    }
    fail(`cannot read ${path}: ${(error as Error).message}`);
  }
}

// Values the row does not allow count as unset.
function storedValues(
  file: SettingsFile,
  migration: Migration & { change: "removed" },
  isUser: boolean,
): Setting[] {
  const [skill = "", name = ""] = migration.key.split(".");
  const setting: CatalogSetting = {
    key: migration.key,
    skill,
    name,
    values: migration.values,
    ...(migration.isText ? { isText: true as const } : {}),
    defaultValue: migration.defaultValue,
    description: "",
  };
  const layers = [
    { where: DEFAULTS_SOURCE, values: file.defaults },
    ...file.scopes.map((scope) => ({ where: scope.key, values: scope.overrides })),
  ];

  return layers.flatMap(({ where, values }): Setting[] => {
    const stored = values[skill]?.[name];
    if (isValid(setting, stored)) {
      return [{ where, value: String(stored) }];
    }

    return isUser && where === DEFAULTS_SOURCE
      ? [{ where, value: migration.defaultValue, isUnset: true }]
      : [];
  });
}

function classify(
  file: SettingsFile,
  migration: Migration,
  catalogKeys: Set<string>,
  isUser: boolean,
): Row {
  const { version, key, note } = migration;
  if (migration.change === "unknown") {
    return { version, key, change: migration.kind, outcome: "unknown", note };
  }
  if (migration.change === "added values") {
    return { version, key, change: migration.change, values: migration.values, note };
  }
  const { change, behavesAs } = migration;
  if (catalogKeys.has(key)) {
    return { version, key, change, outcome: "skipped", behavesAs, note };
  }
  const differs = storedValues(file, migration, isUser).filter(({ value }) => value !== behavesAs);

  return differs.length === 0
    ? { version, key, change, outcome: "no-change", behavesAs, note }
    : { version, key, change, outcome: "change", behavesAs, note, differs };
}

function withoutKey(values: unknown, key: string): unknown {
  const [skill = "", name = ""] = key.split(".");
  if (!isObject(values) || !isObject(values[skill]) || !(name in values[skill])) {
    return values;
  }
  const entry = { ...values[skill] };
  delete entry[name];
  const next = { ...values };
  if (Object.keys(entry).length === 0) {
    delete next[skill];
  } else {
    next[skill] = entry;
  }

  return next;
}

// Keeps the file's key order; a new `graft` entry goes first.
function migrated(json: Json, keys: string[], version: number): Json {
  let next: Json = { ...json };
  for (const key of keys) {
    next = withoutKey(next, key) as Json;
    for (const [scope, entry] of Object.entries(next)) {
      if (isScopeKey(scope) && isObject(entry) && "overrides" in entry) {
        next[scope] = { ...entry, overrides: withoutKey(entry.overrides, key) };
      }
    }
  }
  const graft = isObject(next[GRAFT_KEY]) ? next[GRAFT_KEY] : {};

  return GRAFT_KEY in next
    ? { ...next, [GRAFT_KEY]: { ...graft, settingsVersion: version } }
    : { [GRAFT_KEY]: { settingsVersion: version }, ...next };
}

function report(
  path: string,
  text: string | undefined,
  migrations: Migration[],
  currentVersion: number,
  catalogKeys: Set<string>,
  isUser: boolean,
): Report {
  const parsed = parseSettingsFile(text);
  if (!parsed.isParsed) {
    return { file: path, status: "unreadable", currentVersion, error: parsed.error, rows: [] };
  }
  const { file } = parsed;
  if (file.versionError !== undefined) {
    return {
      file: path,
      status: "malformed",
      currentVersion,
      error: file.versionError,
      rows: [],
    };
  }
  const base = { file: path, version: file.version, currentVersion };
  if (file.version > currentVersion) {
    return { ...base, status: "newer", rows: [] };
  }
  if (file.version === currentVersion) {
    return { ...base, status: "current", rows: [] };
  }
  const rows = migrations
    .filter(({ version }) => version > file.version)
    .map((migration) => classify(file, migration, catalogKeys, isUser));

  return { ...base, status: "behind", rows };
}

async function main(): Promise<void> {
  let parsed;
  try {
    parsed = parseArgs({
      options: {
        user: { type: "string" },
        project: { type: "string" },
        write: { type: "boolean" },
        drop: { type: "string", multiple: true },
      },
      allowPositionals: true,
    });
  } catch {
    fail(USAGE);
  }
  const [target, ...files] = parsed.positionals;
  const drops = parsed.values.drop ?? [];
  if (target === undefined || target === "" || drops.some((key) => !KEY.test(key))) {
    fail(USAGE);
  }
  const markdown = await readText(join(resolve(target), "skills", "settings-catalog.md"));
  if (markdown === undefined) {
    fail(`${target} has no skills/settings-catalog.md`);
  }
  const catalog = parseCatalog(markdown);
  if (!catalog.isParsed) {
    fail(`the settings catalog does not parse: ${catalog.error}`);
  }
  const guide = parseMigrations(markdown);
  if (!guide.isParsed) {
    fail(`the migration guide does not parse: ${guide.error}`);
  }
  const catalogKeys = new Set(catalog.settings.map(({ key }) => key));
  const { user, project } = parsed.values;
  const userFile = resolve(homedir(), ".my-graft", "graft-settings.json");
  const paths = [
    ...(user === undefined ? [] : [{ path: user, isUser: true, isCreated: true }]),
    ...files.map((path) => ({ path, isUser: resolve(path) === userFile, isCreated: false })),
    ...(project === undefined ? [] : projectFilePaths(project)).map((path) => ({
      path,
      isUser: false,
      isCreated: false,
    })),
  ];
  const found: { path: string; text: string | undefined; isUser: boolean; result: Report }[] = [];
  for (const { path, isUser, isCreated } of paths) {
    const text = await readText(path);
    if (text !== undefined || isCreated) {
      const { migrations, currentVersion } = guide;
      const result = report(path, text, migrations, currentVersion, catalogKeys, isUser);
      found.push({ path, text, isUser, result });
    }
  }
  const reports = found.map(({ result }) => result);
  if (parsed.values.write) {
    const unresolved = reports.flatMap(({ file, rows }) =>
      rows
        .filter((row) => "outcome" in row && row.outcome === "change" && !drops.includes(row.key))
        .map((row) => `${row.key} in ${file}`),
    );
    if (unresolved.length > 0) {
      console.log(JSON.stringify(reports, null, 2));
      fail(
        `not written: each changed setting must be back in the catalog or given with --drop: ${unresolved.join(", ")}`,
      );
    }
    const ignoredDrops = drops.filter((key) => catalogKeys.has(key));
    const dropped = drops.filter((key) => !catalogKeys.has(key));
    // The user file is written last, so a failed write leaves it unwritten.
    const userLast = [
      ...found.filter(({ isUser }) => !isUser),
      ...found.filter(({ isUser }) => isUser),
    ];
    for (const { path, text, result } of userLast) {
      if (result.status !== "behind") {
        result.written = false;
        continue;
      }
      const noChange = result.rows.flatMap((row) =>
        "outcome" in row && row.outcome === "no-change" ? [row.key] : [],
      );
      const next = migrated(
        (text === undefined ? {} : JSON.parse(text)) as Json,
        [...noChange, ...dropped],
        guide.currentVersion,
      );
      await writeFile(path, `${JSON.stringify(next, null, 2)}\n`);
      result.written = true;
      if (ignoredDrops.length > 0) {
        result.ignoredDrops = ignoredDrops;
      }
    }
  }
  console.log(JSON.stringify(reports, null, 2));
}

await main();
