// Checks that every "<owner>'s `## Heading`" and "<owner>'s **Label**" in skills and agents names a
// heading or bold label the owner has. An owner is a shared file beside the skills (`common.md`,
// `common-screenshots.md`, `common-clone.md`) or a skill, whose files are its folder's `.md` files.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SKILLS = fileURLToPath(new URL(".", import.meta.url));
const AGENTS = fileURLToPath(new URL("../agents", import.meta.url));
const SHARED = ["common.md", "common-screenshots.md", "common-clone.md"];

function markdownFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => join(dir, name));
}

const skillNames = readdirSync(SKILLS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => markdownFiles(join(SKILLS, name)).some((file) => file.endsWith("SKILL.md")));

const owners = new Map<string, string>([
  ...SHARED.map((file) => [file, readFileSync(join(SKILLS, file), "utf8")] as const),
  ...skillNames.map(
    (name) =>
      [
        name,
        markdownFiles(join(SKILLS, name))
          .map((file) => readFileSync(file, "utf8"))
          .join("\n"),
      ] as const,
  ),
]);

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// An owner at a sentence start may be capitalised.
const OWNER = [...owners.keys()]
  .map((owner) => `[${owner[0]}${owner[0]!.toUpperCase()}]${escape(owner.slice(1))}`)
  .join("|");

// A skill name after an article or determiner ("the plan's `## Repos`") names a plan file or other
// thing, not the skill.
const REFERENCE = new RegExp(
  `(?<!\\b(?:[Tt]he|[Aa]n?|[Ee]ach|[Ee]very|[Tt]his|[Tt]hat|[Ii]ts|[Nn]o) )(?<![\\w.-])(${OWNER})'s (?:\`(#{2,6} [^\`]+)\`|\\*\\*([^*]+)\\*\\*)`,
  "g",
);

function label(text: string): string {
  return text.replace(/[.:]$/, "");
}

const sources = [
  ...SHARED.map((file) => join(SKILLS, file)),
  ...skillNames.flatMap((name) => markdownFiles(join(SKILLS, name))),
  ...markdownFiles(AGENTS),
];

const references = sources.flatMap((source) =>
  [...readFileSync(source, "utf8").matchAll(REFERENCE)].map((match) => ({
    source: relative(join(SKILLS, ".."), source),
    owner: match[1]!.toLowerCase(),
    heading: match[2],
    label: match[3],
  })),
);

describe("cross-file references", () => {
  it("finds the references it checks", () => {
    expect(references.length).toBeGreaterThanOrEqual(40);
  });

  it("resolves each to a heading or bold label its owner has", () => {
    const unresolved = references.filter(({ owner, heading, label: bold }) => {
      const text = owners.get(owner)!;
      if (heading !== undefined) return !new RegExp(`^${escape(heading)}$`, "m").test(text);
      const labels = [...text.matchAll(/\*\*([^*]+)\*\*/g)].map((match) => label(match[1]!));
      return !labels.includes(label(bold!));
    });
    expect(
      unresolved.map(
        ({ source, owner, heading, label: bold }) =>
          `${source}: ${owner}'s ${heading ?? `**${bold}**`}`,
      ),
    ).toEqual([]);
  });
});
