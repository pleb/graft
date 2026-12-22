import { existsSync, readdirSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import { isVersion } from "../../features/version-lib.ts";
import type { Event, Repo, Scenario, Site } from "./events.ts";

export class BuildError extends Error {}

export type Loaded = { scenarios: Scenario[]; repo: Repo };

export type PageData = Loaded & { site: Site };

export type PlayerFile = { name: string; text: string };

const REPO_FILE = "repo.ts";
const EMPTY_REPO: Repo = { name: "", files: {} };

async function defaultExport(path: string): Promise<unknown> {
  const module = (await import(pathToFileURL(path).href)) as { default?: unknown };
  if (module.default === undefined) throw new BuildError(`${path} has no default export`);
  return module.default;
}

export async function loadScenarios(dir: string): Promise<Loaded> {
  const root = resolve(dir);
  if (!existsSync(root)) return { scenarios: [], repo: EMPTY_REPO };
  const names = readdirSync(root)
    .filter((name) => name.endsWith(".ts") && name !== REPO_FILE)
    .sort();
  const scenarios: Scenario[] = [];
  for (const name of names) scenarios.push((await defaultExport(join(root, name))) as Scenario);
  const repoPath = join(root, REPO_FILE);
  const repo = existsSync(repoPath) ? ((await defaultExport(repoPath)) as Repo) : EMPTY_REPO;
  return { scenarios, repo };
}

const UPSTREAM = "pleb/graft";
const REPO_NAME = /^[\w.-]+\/[\w.-]+$/;
const INSTALL_HEADING = "## Install";
const INSTALL_PREFIX = "Claude, install Graft";

// The install lines that name agent-install.md on the `version` branch of `repo`: the public form,
// then the private one, quoted because zsh expands an unquoted `?`.
export function installLines(repo: string, version: string): string[] {
  return [
    `${INSTALL_PREFIX} https://raw.githubusercontent.com/${repo}/${version}/agent-install.md`,
    `${INSTALL_PREFIX} by reading agent-install.md from ${repo} with gh api -H "Accept: application/vnd.github.raw" "repos/${repo}/contents/agent-install.md?ref=${version}"`,
  ];
}

function installVersion(line: string): string | undefined {
  const match = line.match(/\/([^/]+)\/agent-install\.md$|\?ref=([^"]+)"$/);
  const version = match?.[1] ?? match?.[2];
  return version !== undefined && isVersion(version) ? version : undefined;
}

export function resolveSite(root: string, repo?: string): Site {
  let resolved = repo;
  const modsPath = join(root, "INTERSTOCK-MODS.md");
  if (resolved === undefined && existsSync(modsPath)) {
    const first = readFileSync(modsPath, "utf8").split("\n")[0];
    resolved = first.match(/[\w.-]+\/[\w.-]+/)?.[0];
    if (resolved === undefined)
      throw new BuildError(`${modsPath}: the first line names no owner/repo`);
  }
  resolved ??= UPSTREAM;
  if (!REPO_NAME.test(resolved)) throw new BuildError(`${resolved} is not an owner/repo`);

  const lines = readFileSync(join(root, "README.md"), "utf8").split(/\r?\n/);
  const start = lines.indexOf(INSTALL_HEADING);
  if (start === -1) throw new BuildError(`README.md has no ${INSTALL_HEADING} section`);
  const end = lines.findIndex((line, at) => at > start && line.startsWith("## "));
  const found = lines
    .slice(start + 1, end === -1 ? undefined : end)
    .filter((line) => line.startsWith(INSTALL_PREFIX));
  if (found.length !== 1)
    throw new BuildError(
      `README.md's ${INSTALL_HEADING} section holds ${found.length} lines starting "${INSTALL_PREFIX}", not 1`,
    );
  const installLine = found[0];
  const version = installVersion(installLine);
  if (version === undefined || !installLines(resolved, version).includes(installLine))
    throw new BuildError(
      `README.md's install line does not name agent-install.md on a version branch of ${resolved}: ${installLine}`,
    );
  return { repo: resolved, installLine };
}

type Indexed = { event: Event; index: number };

function flatten(scenario: Scenario, earlier: string[]): Indexed[] {
  return scenario.events
    .map((event, index) => ({ event, index }))
    .filter(
      ({ event }) =>
        (event.after ?? []).every((id) => earlier.includes(id)) &&
        !(event.notAfter ?? []).some((id) => earlier.includes(id)),
    );
}

type State = {
  files: Map<string, string>;
  agents: Set<string>;
  prs: Set<number>;
  commits: Set<string>;
  chapters: Set<string>;
  prEvent: boolean;
};

function cloneState(state: State): State {
  return {
    files: new Map(state.files),
    agents: new Set(state.agents),
    prs: new Set(state.prs),
    commits: new Set(state.commits),
    chapters: new Set(state.chapters),
    prEvent: state.prEvent,
  };
}

function occurrences(text: string, find: string): number {
  if (find === "") return 0;
  let count = 0;
  for (let at = text.indexOf(find); at !== -1; at = text.indexOf(find, at + 1)) count++;
  return count;
}

function prFrom(from: string | undefined): number | undefined {
  const match = from?.match(/^pr:(\d+)$/);
  return match ? Number(match[1]) : undefined;
}

function firstPrompt(events: Indexed[]): string | undefined {
  const found = events.find(({ event }) => event.type === "prompt");
  return found?.event.type === "prompt" ? found.event.text : undefined;
}

function findCycle(byId: Map<string, Scenario>): string[] | undefined {
  const done = new Set<string>();
  const stack: string[] = [];
  const visit = (id: string): string[] | undefined => {
    const at = stack.indexOf(id);
    if (at !== -1) return [...stack.slice(at), id];
    if (done.has(id)) return undefined;
    stack.push(id);
    for (const event of byId.get(id)?.events ?? []) {
      if (event.type !== "handoff") continue;
      for (const choice of event.choices) {
        if (!byId.has(choice.next)) continue;
        const cycle = visit(choice.next);
        if (cycle) return cycle;
      }
    }
    stack.pop();
    done.add(id);
    return undefined;
  };
  for (const id of byId.keys()) {
    const cycle = visit(id);
    if (cycle) return cycle;
  }
  return undefined;
}

// Replays every path from every start and helper scenario and returns each failure found.
export function check(scenarios: Scenario[], repo: Repo): string[] {
  const failures = new Set<string>();
  const byId = new Map<string, Scenario>();
  for (const scenario of scenarios) {
    if (byId.has(scenario.id)) failures.add(`Scenario id ${scenario.id} repeats`);
    byId.set(scenario.id, scenario);
  }
  const cycle = findCycle(byId);
  if (cycle) {
    failures.add(`The hand-off graph has a cycle: ${cycle.join(" › ")}`);
    return [...failures];
  }

  const walk = (scenario: Scenario, earlier: string[], state: State): void => {
    const path = [...earlier, scenario.id];
    const fail = (index: number, type: string, message: string): void => {
      failures.add(`${path.join(" › ")}: ${scenario.id} event ${index} (${type}): ${message}`);
    };
    const events = flatten(scenario, earlier);
    for (const [position, { event, index }] of events.entries()) {
      const failHere = (message: string): void => fail(index, event.type, message);
      switch (event.type) {
        case "chapter":
          if (state.chapters.has(event.id)) failHere(`chapter id ${event.id} repeats`);
          state.chapters.add(event.id);
          break;
        case "ask":
          for (const question of event.questions) {
            const labels = question.options.map((option) => option.label);
            if (!labels.includes(question.answer))
              failHere(`answer "${question.answer}" is not an option of "${question.question}"`);
            else if (question.recommended && question.answer !== labels[0])
              failHere(
                `"${question.question}" is recommended but not answered with its first option`,
              );
          }
          break;
        case "agent.start": {
          if (state.agents.has(event.id)) failHere(`agent ${event.id} starts while running`);
          state.agents.add(event.id);
          const pr = prFrom(event.from);
          if (pr !== undefined && !state.prs.has(pr)) failHere(`PR #${pr} is not on stage`);
          break;
        }
        case "agent.done":
          if (!state.agents.delete(event.id))
            failHere(`agent ${event.id} finishes without starting`);
          break;
        case "file.create":
          state.files.set(event.path, event.content);
          break;
        case "file.modify": {
          let text = state.files.get(event.path);
          if (text === undefined) {
            failHere(`${event.path} does not exist`);
            break;
          }
          for (const edit of event.edits) {
            const count = occurrences(text, edit.find);
            if (count !== 1) {
              failHere(`find ${JSON.stringify(edit.find)} occurs ${count} times in ${event.path}`);
              continue;
            }
            text = text.replace(edit.find, () => edit.replace);
          }
          state.files.set(event.path, text);
          break;
        }
        case "git.commit":
          state.commits.add(event.id);
          break;
        case "pr.seed":
          state.prs.add(event.number);
          break;
        case "pr.open":
          for (const id of event.commits)
            if (!state.commits.has(id)) failHere(`commit ${id} is not a git.commit id`);
          state.prs.add(event.number);
          state.prEvent = true;
          break;
        case "pr.comment":
          if (!state.prs.has(event.number)) failHere(`PR #${event.number} is not on stage`);
          state.prEvent = true;
          break;
        case "end":
          if (!state.prEvent && !scenario.endsWithoutPr)
            failHere("end follows no pr.open or pr.comment");
          break;
        case "handoff":
          if (position !== events.length - 1) failHere("handoff is not the last event");
          if (event.choices.length === 0) failHere("handoff has no choices");
          break;
      }
    }

    const last = events.at(-1)?.event;
    if (last?.type !== "handoff") {
      if (last?.type !== "end") failures.add(`${path.join(" › ")}: the path does not end in end`);
      if (state.agents.size > 0)
        failures.add(
          `${path.join(" › ")}: agents never finish: ${[...state.agents].sort().join(", ")}`,
        );
      return;
    }
    const handoffIndex = events.at(-1)!.index;
    for (const choice of last.choices) {
      const next = byId.get(choice.next);
      if (!next) {
        fail(handoffIndex, "handoff", `names unknown scenario ${choice.next}`);
        continue;
      }
      const prompt = firstPrompt(flatten(next, path));
      if (prompt !== choice.command)
        fail(
          handoffIndex,
          "handoff",
          `command ${JSON.stringify(choice.command)} is not ${next.id}'s first prompt ${JSON.stringify(prompt ?? null)}`,
        );
      walk(next, path, cloneState(state));
    }
  };

  for (const scenario of scenarios) {
    if (scenario.kind === "continue") continue;
    walk(scenario, [], {
      files: new Map(Object.entries(repo.files)),
      agents: new Set(),
      prs: new Set(),
      commits: new Set(),
      chapters: new Set(),
      prEvent: false,
    });
  }
  return [...failures];
}

// Copied from skills/diff/build-lib.ts so the diff skill stays independent.
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(
    /[<>&\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

const IMPORT = /^[ \t]*import\s+([^;"']*?)\s*from\s*(["'])([^"']*)\2[ \t]*;?/gm;
const SIBLING = /^\.\/[^/]+\.ts$/;
// These regexes are line-based, so player files must not hold string or template lines that start
// with import or export.
const EXPORT_DECLARATION =
  /^([ \t]*)export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm;
const LEFTOVER = /^[ \t]*(import|export)\b.*$/m;
const IDENTIFIER = /[A-Za-z_$][\w$]*/g;

// Whether the declaration from `start` has a comma outside brackets before its semicolon.
function declaresSeveral(code: string, start: number): boolean {
  let depth = 0;
  for (let at = start; at < code.length; at++) {
    const char = code[at];
    if (char === '"' || char === "'" || char === "`") {
      for (at++; at < code.length && code[at] !== char; at++) if (code[at] === "\\") at++;
    } else if (code.startsWith("//", at))
      at = code.indexOf("\n", at) === -1 ? code.length : code.indexOf("\n", at);
    else if (code.startsWith("/*", at))
      at = code.indexOf("*/", at) === -1 ? code.length : code.indexOf("*/", at) + 1;
    else if ("([{".includes(char)) depth++;
    else if (")]}".includes(char)) depth--;
    else if (depth === 0 && char === ";") return false;
    else if (depth === 0 && char === ",") return true;
  }
  return false;
}

// Declarations formatted at column 0 are the top-level ones.
function topLevelNames(file: string, code: string): string[] {
  const names: string[] = [];
  for (const match of code.matchAll(
    /^(?:(?:async\s+)?function\*?\s*([A-Za-z_$][\w$]*)|class\s+([A-Za-z_$][\w$]*)|(?:const|let|var)\s+(\{[^}]*\}|\[[^\]]*\]|[A-Za-z_$][\w$]*))/gm,
  )) {
    const name = match[1] ?? match[2];
    if (name) {
      names.push(name);
      continue;
    }
    const binding = match[3];
    if (declaresSeveral(code, match.index + match[0].length))
      throw new BuildError(`${file}: declare one top-level name per statement: ${match[0]}`);
    if (binding.startsWith("{") || binding.startsWith("[")) {
      // In `{ key: alias }` the alias is the bound name.
      const inner = binding.slice(1, -1).replace(/[A-Za-z_$][\w$]*\s*:/g, "");
      names.push(...(inner.replace(/=[^,]*/g, "").match(IDENTIFIER) ?? []));
    } else names.push(binding);
  }
  return names;
}

// Browser globals the player may use bare, which a top-level name of the joined scope would hide.
const BROWSER_GLOBALS = new Set([
  "window",
  "self",
  "document",
  "history",
  "location",
  "navigator",
  "screen",
  "visualViewport",
  "localStorage",
  "sessionStorage",
  "performance",
  "crypto",
  "console",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "queueMicrotask",
  "structuredClone",
  "fetch",
  "matchMedia",
  "getComputedStyle",
  "scrollX",
  "scrollY",
  "scrollTo",
  "scrollBy",
  "innerWidth",
  "innerHeight",
  "devicePixelRatio",
  "CSS",
  "ResizeObserver",
  "MutationObserver",
  "IntersectionObserver",
  "Element",
  "HTMLElement",
  "HTMLButtonElement",
  "HTMLInputElement",
  "HTMLAnchorElement",
  "SVGSVGElement",
  "Node",
  "NodeFilter",
  "Event",
  "CustomEvent",
  "KeyboardEvent",
  "MouseEvent",
  "URL",
  "URLSearchParams",
  "DOMRect",
  "Array",
  "Object",
  "String",
  "Number",
  "Boolean",
  "Symbol",
  "Map",
  "Set",
  "WeakMap",
  "Promise",
  "JSON",
  "Math",
  "Date",
  "RegExp",
  "Error",
  "Infinity",
  "NaN",
  "undefined",
]);

// Characters after which a `/` starts a regular expression rather than a division.
const REGEX_AFTER = "(,=:[!&|?{};+-*%<>~^";
// Keywords with the same effect.
const REGEX_AFTER_KEYWORDS = new Set([
  "await",
  "case",
  "delete",
  "do",
  "else",
  "in",
  "instanceof",
  "new",
  "of",
  "return",
  "throw",
  "typeof",
  "void",
  "yield",
]);

// Identifiers the code reads bare: not after a `.`, not object keys, not inside strings, comments
// or regular expressions.
function bareReferences(code: string): Set<string> {
  const found = new Set<string>();
  // Brace depths at which a template literal's `${` opened.
  const templates: number[] = [];
  let depth = 0;
  let previous = "";
  const skipString = (at: number, quote: string): number => {
    for (at++; at < code.length && code[at] !== quote; at++) if (code[at] === "\\") at++;
    return at;
  };
  // From inside a template literal, the index of its end or of the `${` that pauses it.
  const skipTemplate = (at: number): number => {
    for (; at < code.length; at++) {
      if (code[at] === "\\") at++;
      else if (code[at] === "`") return at;
      else if (code.startsWith("${", at)) {
        templates.push(depth);
        depth++;
        return at + 1;
      }
    }
    return at;
  };
  for (let at = 0; at < code.length; at++) {
    const char = code[at];
    if (/\s/.test(char)) continue;
    if (char === '"' || char === "'") at = skipString(at, char);
    else if (char === "`") at = skipTemplate(at + 1);
    else if (code.startsWith("//", at))
      at = code.indexOf("\n", at) === -1 ? code.length : code.indexOf("\n", at);
    else if (code.startsWith("...", at)) {
      at += 2;
      previous = ",";
      continue;
    } else if (code.startsWith("++", at) || code.startsWith("--", at)) {
      at++;
      // After an operand the operator is postfix, so a following `/` divides.
      if (previous === "a" || previous === ")" || previous === "]") continue;
      previous = "+";
      continue;
    } else if (code.startsWith("/*", at))
      at = code.indexOf("*/", at) === -1 ? code.length : code.indexOf("*/", at) + 1;
    else if (char === "/" && (previous === "" || REGEX_AFTER.includes(previous))) {
      let inClass = false;
      for (at++; at < code.length; at++) {
        if (code[at] === "\\") at++;
        else if (code[at] === "[") inClass = true;
        else if (code[at] === "]") inClass = false;
        else if (code[at] === "/" && !inClass) break;
      }
    } else if (char === "{") depth++;
    else if (char === "}") {
      depth--;
      if (templates.at(-1) === depth) {
        templates.pop();
        at = skipTemplate(at + 1);
      }
    } else if (/[A-Za-z_$]/.test(char)) {
      const name = code.slice(at).match(/^[A-Za-z_$][\w$]*/)![0];
      const key = /^\s*:/.test(code.slice(at + name.length)) && "{,".includes(previous);
      if (previous !== "." && !key) found.add(name);
      at += name.length - 1;
      previous = REGEX_AFTER_KEYWORDS.has(name) ? "(" : "a";
      continue;
    }
    previous = char;
  }
  return found;
}

// Names an import clause binds, such as `a` and `c` in `{ a, b as c }`.
function importedNames(clause: string): string[] {
  return clause
    .replace(/^type\s+/, "")
    .replace(/[{}]/g, "")
    .split(",")
    .map((part) =>
      part
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)
        .at(-1)!,
    )
    .filter((name) => name !== "");
}

// Joins the player files, in dependency order, into one classic script.
export function linkPlayer(files: PlayerFile[]): string {
  const owners = new Map<string, string>();
  const parts: string[] = [];
  const uses: { file: string; imported: Set<string>; code: string }[] = [];
  for (const file of files) {
    const imported = new Set<string>();
    let code = stripTypeScriptTypes(file.text);
    code = code.replace(IMPORT, (statement, clause: string, _quote: string, from: string) => {
      if (/^\*\s*as\b/.test(clause) || /,\s*\*\s*as\b/.test(clause))
        throw new BuildError(`${file.name}: namespace import: ${statement.trim()}`);
      if (!SIBLING.test(from))
        throw new BuildError(`${file.name}: import from outside player/: ${statement.trim()}`);
      for (const name of importedNames(clause)) imported.add(name);
      return "";
    });
    uses.push({ file: file.name, imported, code });
    code = code.replace(EXPORT_DECLARATION, "$1");
    const leftover = code.match(LEFTOVER);
    if (leftover)
      throw new BuildError(`${file.name}: leftover ${leftover[1]}: ${leftover[0].trim()}`);
    for (const name of topLevelNames(file.name, code)) {
      const owner = owners.get(name);
      if (owner !== undefined)
        throw new BuildError(`${file.name}: top-level name ${name} is also declared in ${owner}`);
      owners.set(name, file.name);
    }
    parts.push(`// ${file.name}\n${code.trim()}`);
  }
  for (const { file, imported, code } of uses)
    for (const name of bareReferences(code)) {
      const owner = owners.get(name);
      if (owner !== undefined && owner !== file && !imported.has(name) && BROWSER_GLOBALS.has(name))
        throw new BuildError(
          `${owner}: top-level name ${name} hides the browser global ${name}, which ${file} uses`,
        );
    }
  const body = `(() => {\n"use strict";\n${parts.join("\n\n")}\n})();`;
  if (/<\/script|<!--/i.test(body))
    throw new BuildError("The player holds </script or <!--, which would end its script early");
  try {
    new vm.Script(body);
  } catch (error) {
    throw new BuildError(`The linked player does not parse: ${(error as Error).message}`);
  }
  return `<script>\n${body}\n</script>`;
}

export function renderPage(template: string, data: PageData, player: string): string {
  const values: Record<string, string> = {
    __SIM_DATA__: scriptJson(data),
    __SIM_PLAYER__: player,
  };
  for (const placeholder of Object.keys(values))
    if (template.split(placeholder).length !== 2)
      throw new BuildError(`The template must hold ${placeholder} once`);
  return template.replace(/__SIM_[A-Z]+__/g, (placeholder) => values[placeholder] ?? placeholder);
}
