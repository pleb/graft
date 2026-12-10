import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCatalog, parseMigrations, parseSettingsPage } from "./settings-catalog.ts";
import type { CatalogSetting, Migration } from "./settings-catalog.ts";

const TABLE = `## Settings

Intro.

| Key       | Values            | Default | What it does |
| --------- | ----------------- | ------- | ------------ |
| \`a.one\` | \`always\`, \`never\` | ask     | Does one.    |

After.

## Next
`;

const TWO_ROWS = TABLE.replace(
  "| Does one.    |\n",
  "| Does one.    |\n| `b.two` | `on`              | ask     | Does two.    |\n",
);

describe("parseCatalog", () => {
  it("reads every setting in the real settings-catalog.md", () => {
    const markdown = readFileSync(new URL("./settings-catalog.md", import.meta.url), "utf8");
    const catalog = parseCatalog(markdown);

    expect(catalog).toMatchObject({ isParsed: true });
    if (!catalog.isParsed) {
      return;
    }
    expect(catalog.settings.map((setting) => setting.key)).toEqual([
      "common.reviewerModel",
      "common.routineQuestions",
      "plan.outsideRepoPlans",
      "plan.questionsPerRound",
      "plan.manualChecksQuestion",
      "plan.finishQuestion",
      "plan.clearQuestions",
      "roadmap.publish",
      "research.artifact",
      "research.uncommittedChanges",
      "research.steer",
      "orchestrate.finishedPlan",
      "orchestrate.manualChecks",
      "orchestrate.agentDoesManualChecks",
      "diff.comments",
      "diff.fileList",
      "pr.state",
      "pr.mode",
      "update.mode",
      "update.notify",
    ]);
    expect(catalog.settings).toMatchObject([
      { skill: "common", name: "reviewerModel", values: ["fable", "sonnet"], defaultValue: "opus" },
      { skill: "common", name: "routineQuestions", values: ["auto"], defaultValue: "ask" },
      {
        skill: "plan",
        name: "outsideRepoPlans",
        values: ["always", "here", "never"],
        defaultValue: "ask",
      },
      { skill: "plan", name: "questionsPerRound", values: ["1", "2", "4"], defaultValue: "3" },
      {
        skill: "plan",
        name: "manualChecksQuestion",
        values: ["finish"],
        defaultValue: "orchestrate",
      },
      { skill: "plan", name: "finishQuestion", values: ["skip"], defaultValue: "ask" },
      { skill: "plan", name: "clearQuestions", values: ["default"], defaultValue: "ask" },
      { skill: "roadmap", name: "publish", values: ["github"], defaultValue: "local" },
      { skill: "research", name: "artifact", values: ["true"], defaultValue: "false" },
      {
        skill: "research",
        name: "uncommittedChanges",
        values: ["always", "never"],
        defaultValue: "ask",
      },
      { skill: "research", name: "steer", values: ["auto"], defaultValue: "ask" },
      {
        skill: "orchestrate",
        name: "finishedPlan",
        values: ["archive", "delete"],
        defaultValue: "leave",
      },
      {
        skill: "orchestrate",
        name: "manualChecks",
        values: ["pause", "defer"],
        defaultValue: "ask",
      },
      {
        skill: "orchestrate",
        name: "agentDoesManualChecks",
        values: ["true"],
        defaultValue: "false",
      },
      { skill: "diff", name: "comments", values: ["auto"], defaultValue: "batch" },
      { skill: "diff", name: "fileList", values: ["tree"], defaultValue: "flat" },
      { skill: "pr", name: "state", values: ["ready"], defaultValue: "draft" },
      { skill: "pr", name: "mode", values: ["auto"], defaultValue: "manual" },
      { skill: "update", name: "mode", values: ["auto"], defaultValue: "ask" },
      {
        skill: "update",
        name: "notify",
        values: ["daily", "sha", "persistent", "off"],
        defaultValue: "session",
      },
    ]);
    for (const setting of catalog.settings) {
      expect(setting.description).not.toBe("");
    }
    expect(catalog.settings.filter((setting) => setting.shownWhen !== undefined)).toMatchObject([
      {
        key: "plan.manualChecksQuestion",
        shownWhen: { key: "orchestrate.manualChecks", value: "ask" },
      },
    ]);
  });

  it("trims padded cells and stops at the table's end", () => {
    expect(parseCatalog(TABLE)).toEqual({
      isParsed: true,
      settings: [
        {
          key: "a.one",
          skill: "a",
          name: "one",
          values: ["always", "never"],
          defaultValue: "ask",
          description: "Does one.",
        },
      ],
    });
  });

  it("refuses a file with no Settings section", () => {
    expect(parseCatalog("# Rules\n")).toMatchObject({ isParsed: false });
  });

  it("refuses changed columns", () => {
    expect(parseCatalog(TABLE.replace("What it does", "Meaning"))).toMatchObject({
      isParsed: false,
    });
  });

  it("refuses a key without backticks or a skill", () => {
    expect(parseCatalog(TABLE.replace("`a.one`", "a.one"))).toMatchObject({ isParsed: false });
    expect(parseCatalog(TABLE.replace("`a.one`", "`one`"))).toMatchObject({ isParsed: false });
  });

  it("refuses a value without backticks", () => {
    expect(parseCatalog(TABLE.replace("`never`", "never"))).toMatchObject({ isParsed: false });
  });

  it("refuses an extra cell", () => {
    expect(parseCatalog(TABLE.replace("Does one.    |", "Does one. | x |"))).toMatchObject({
      isParsed: false,
    });
  });

  it("reads a second row", () => {
    const catalog = parseCatalog(TWO_ROWS);
    expect(catalog.isParsed && catalog.settings.map((setting) => setting.key)).toEqual([
      "a.one",
      "b.two",
    ]);
  });

  it("refuses a row that lost its leading pipe, so no setting is dropped", () => {
    expect(parseCatalog(TWO_ROWS.replace("| `a.one`", "`a.one`"))).toMatchObject({
      isParsed: false,
    });
    expect(parseCatalog(TWO_ROWS.replace("| `b.two`", "`b.two`"))).toMatchObject({
      isParsed: false,
    });
  });

  it("refuses a duplicate key", () => {
    expect(parseCatalog(TWO_ROWS.replace("`b.two`", "`a.one`"))).toMatchObject({
      isParsed: false,
      error: expect.stringContaining("listed twice"),
    });
  });

  it("refuses a value listed twice in a row", () => {
    expect(parseCatalog(TABLE.replace("`never`", "`always`"))).toMatchObject({
      isParsed: false,
      error: expect.stringContaining("listed twice"),
    });
  });

  it("refuses a row that lists its default as a value", () => {
    expect(parseCatalog(TABLE.replace("`never`", "`ask`"))).toMatchObject({
      isParsed: false,
      error: expect.stringContaining("the default is also listed"),
    });
  });

  it("refuses a key under the reserved graft skill", () => {
    expect(parseCatalog(TABLE.replace("`a.one`", "`graft.one`"))).toMatchObject({
      isParsed: false,
      error: expect.stringContaining("reserved"),
    });
  });

  describe("text", () => {
    const TEXT = TABLE.replace(
      "| Does one.    |\n",
      "| Does one.    |\n| `b.two` | text | Other model | Names it. |\n",
    );

    it("reads a bare text Values cell as a free-text setting with no values", () => {
      expect(parseCatalog(TEXT)).toMatchObject({
        isParsed: true,
        settings: [
          { key: "a.one", values: ["always", "never"] },
          {
            key: "b.two",
            values: [],
            isText: true,
            defaultValue: "Other model",
            description: "Names it.",
          },
        ],
      });
      const catalog = parseCatalog(TEXT);
      expect(catalog.isParsed && catalog.settings[0]).not.toHaveProperty("isText");
    });

    it("reads a backticked text as a listed value and refuses text in a list", () => {
      expect(parseCatalog(TEXT.replace("| text |", "| `text` |"))).toMatchObject({
        isParsed: true,
        settings: [{}, { values: ["text"] }],
      });
      expect(parseCatalog(TEXT.replace("| text |", "| text, `a` |"))).toMatchObject({
        isParsed: false,
      });
    });

    it("reads a condition on any value of a text setting", () => {
      const shown = `## Settings

| Key       | Values | Default     | Shown when      | What it does |
| --------- | ------ | ----------- | --------------- | ------------ |
| \`a.one\` | text   | Other model |                 | Names it.    |
| \`b.two\` | \`on\`   | off         | \`a.one = GPT\` | Does two.    |
`;
      expect(parseCatalog(shown)).toMatchObject({
        isParsed: true,
        settings: [{ isText: true }, { shownWhen: { key: "a.one", value: "GPT" } }],
      });
    });
  });

  describe("Shown when", () => {
    const SHOWN = `## Settings

| Key       | Values            | Default | Shown when | What it does |
| --------- | ----------------- | ------- | ---------- | ------------ |
| \`a.one\` | \`always\`, \`never\` | ask     |            | Does one.    |
| \`b.two\` | \`on\`              | off     | CONDITION  | Does two.    |
`;
    const shown = (condition: string) => parseCatalog(SHOWN.replace("CONDITION", condition));

    it("reads a condition on a listed value or the Default, and none from an empty cell", () => {
      expect(shown("`a.one = never`")).toMatchObject({
        isParsed: true,
        settings: [{ key: "a.one" }, { key: "b.two", shownWhen: { key: "a.one", value: "never" } }],
      });
      expect(shown("`a.one = ask`")).toMatchObject({
        settings: [{}, { shownWhen: { key: "a.one", value: "ask" } }],
      });
      const catalog = shown("");
      expect(catalog.isParsed && catalog.settings.map((setting) => setting.shownWhen)).toEqual([
        undefined,
        undefined,
      ]);
    });

    it("reads a condition on a later row", () => {
      const later = SHOWN.replace("|            | Does one.", "| `b.two = on` | Does one.").replace(
        "CONDITION",
        "",
      );
      expect(parseCatalog(later)).toMatchObject({
        settings: [{ shownWhen: { key: "b.two", value: "on" } }, {}],
      });
    });

    it("refuses a condition naming an unknown key", () => {
      expect(shown("`c.three = on`")).toMatchObject({
        isParsed: false,
        error: expect.stringContaining("unknown key"),
      });
    });

    it("refuses a condition on a value the key cannot take", () => {
      expect(shown("`a.one = sometimes`")).toMatchObject({
        isParsed: false,
        error: expect.stringContaining("which it cannot be"),
      });
    });

    it.each(["a.one = never", "`a.one=never`", "`a.one`", "`a.one = never` x"])(
      "refuses the unreadable condition %j",
      (condition) => {
        expect(shown(condition)).toMatchObject({ isParsed: false });
      },
    );
  });
});

const PAGE = `# Settings

Intro with a bullet:

- not a setting.

## First

Prose before the section's first entry.

### \`a.one\`

Does one. Over two lines.

- \`ask\` (default)
- \`always\`: always does it.
- \`never\`

Prose after the bullets.

### \`b.two\`

Names it. Applies only when \`a.one\` is \`never\`.

- Any text (default: \`Other model\`)

## After

- not a setting either.
`;

const MIGRATIONS = `## Settings

## Migrations

Note.

<!-- oxfmt-ignore -->
| Version | Key | Change | Values | Default | Behaves as | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | \`a.one\` | added values | \`never\` | | | Adds never. |
| 2 | \`b.two\` | removed | \`ask\`, \`on\` | ask | on | |
| 2 | \`c.three\` | removed | text | Be brief. | Be terse. | |
| 3 | \`d.four\` | renamed | \`e.five\` | | | |
`;

function migrationErrors(migrations: Migration[], settings: CatalogSetting[]): string[] {
  const errors: string[] = [];
  migrations.forEach((migration, index) => {
    if (migration.change === "added values") {
      const isRemovedLater = migrations
        .slice(index + 1)
        .some((later) => later.change === "removed" && later.key === migration.key);
      const setting = settings.find(({ key }) => key === migration.key);
      const isListed = migration.values.every((value) => setting?.values.includes(value));
      if (!isRemovedLater && !isListed) {
        errors.push(`${migration.key} is not in the catalog with ${migration.values.join(", ")}`);
      }
    }
    if (migration.change === "removed" && !migration.isText) {
      if (!migration.values.includes(migration.defaultValue)) {
        errors.push(`${migration.key} defaults to ${migration.defaultValue}, which is not a value`);
      }
      if (!migration.values.includes(migration.behavesAs)) {
        errors.push(`${migration.key} behaves as ${migration.behavesAs}, which is not a value`);
      }
    }
  });
  return errors;
}

describe("parseMigrations", () => {
  it("reads the real Migrations table and checks its rows against the catalog", () => {
    const markdown = readFileSync(new URL("./settings-catalog.md", import.meta.url), "utf8");
    const catalog = parseCatalog(markdown);
    const guide = parseMigrations(markdown);

    expect(guide).toMatchObject({ isParsed: true });
    if (!guide.isParsed || !catalog.isParsed) {
      throw new Error("the catalog or the migration guide does not parse");
    }
    expect(guide.currentVersion).toBe(
      Math.max(0, ...guide.migrations.map(({ version }) => version)),
    );
    expect(migrationErrors(guide.migrations, catalog.settings)).toEqual([]);
  });

  it("reads each kind, keeps an unknown Change, and takes the highest Version", () => {
    expect(parseMigrations(MIGRATIONS)).toEqual({
      isParsed: true,
      currentVersion: 3,
      migrations: [
        {
          version: 1,
          key: "a.one",
          change: "added values",
          values: ["never"],
          note: "Adds never.",
        },
        {
          version: 2,
          key: "b.two",
          change: "removed",
          values: ["ask", "on"],
          defaultValue: "ask",
          behavesAs: "on",
          note: "",
        },
        {
          version: 2,
          key: "c.three",
          change: "removed",
          values: [],
          isText: true,
          defaultValue: "Be brief.",
          behavesAs: "Be terse.",
          note: "",
        },
        { version: 3, key: "d.four", change: "unknown", kind: "renamed", note: "" },
      ],
    });
  });

  it("reads an empty table as version 0", () => {
    const empty = MIGRATIONS.slice(0, MIGRATIONS.indexOf("| 1 |"));
    expect(parseMigrations(empty)).toEqual({ isParsed: true, migrations: [], currentVersion: 0 });
  });

  it.each([
    ["no Migrations section", "## Settings\n"],
    ["changed columns", MIGRATIONS.replace("Behaves as", "Acts as")],
    ["the six-column header", MIGRATIONS.replace("| Default | Behaves as |", "| Behaves as |")],
    ["a zero Version", MIGRATIONS.replace("| 1 |", "| 0 |")],
    ["a non-integer Version", MIGRATIONS.replace("| 1 |", "| 1.5 |")],
    ["rows out of version order", MIGRATIONS.replace("| 1 |", "| 4 |")],
    ["an added values row with a Default", MIGRATIONS.replace("| `never` | |", "| `never` | x |")],
    [
      "an added values row with Behaves as",
      MIGRATIONS.replace("| `never` | | |", "| `never` | | x |"),
    ],
    ["a removed row without a Default", MIGRATIONS.replace("| ask | on |", "| | on |")],
    ["a removed row without Behaves as", MIGRATIONS.replace("| ask | on |", "| ask | |")],
    ["a value without backticks", MIGRATIONS.replace("`never`", "never")],
    ["a key without backticks", MIGRATIONS.replace("`b.two`", "b.two")],
    ["an extra cell", MIGRATIONS.replace("| Adds never. |", "| Adds never. | x |")],
  ])("refuses %s", (_, markdown) => {
    expect(parseMigrations(markdown)).toMatchObject({ isParsed: false });
  });

  it("checks rows in version order against the catalog", () => {
    const setting = (key: string, values: string[]): CatalogSetting => ({
      key,
      skill: key.split(".")[0]!,
      name: key.split(".")[1]!,
      values,
      defaultValue: "ask",
      description: "",
    });
    const guide = parseMigrations(MIGRATIONS);
    if (!guide.isParsed) {
      throw new Error(guide.error);
    }
    const known = guide.migrations.filter(({ change }) => change !== "unknown");
    expect(migrationErrors(known, [setting("a.one", ["always", "never"])])).toEqual([]);
    expect(
      migrationErrors(known, [setting("a.one", ["always", "never"]), setting("b.two", ["on"])]),
    ).toEqual([]);
    expect(migrationErrors(known, [setting("a.one", ["always"])])).toEqual([
      "a.one is not in the catalog with never",
    ]);
    const removedLater: Migration[] = [
      ...known,
      {
        version: 4,
        key: "a.one",
        change: "removed",
        values: ["ask", "never"],
        defaultValue: "ask",
        behavesAs: "never",
        note: "",
      },
    ];
    expect(migrationErrors(removedLater, [])).toEqual([]);
    expect(
      migrationErrors(
        [
          {
            version: 1,
            key: "b.two",
            change: "removed",
            values: ["on"],
            defaultValue: "off",
            behavesAs: "ask",
            note: "",
          },
        ],
        [setting("b.two", ["on"])],
      ),
    ).toEqual([
      "b.two defaults to off, which is not a value",
      "b.two behaves as ask, which is not a value",
    ]);
  });
});

describe("parseSettingsPage", () => {
  it("reads text, bare and free-text bullets, a condition, and ignores prose around entries", () => {
    expect(parseSettingsPage(PAGE)).toEqual([
      {
        key: "a.one",
        skill: "a",
        name: "one",
        values: ["always", "never"],
        defaultValue: "ask",
        description: "Does one. Over two lines.",
      },
      {
        key: "b.two",
        skill: "b",
        name: "two",
        values: [],
        isText: true,
        defaultValue: "Other model",
        description: "Names it.",
        shownWhen: { key: "a.one", value: "never" },
      },
    ]);
  });

  it("reads a condition sentence that wraps across lines", () => {
    expect(
      parseSettingsPage(
        PAGE.replace("Names it. Applies only when", "Names it.\nApplies only\nwhen"),
      ).map(({ description, shownWhen }) => ({ description, shownWhen }))[1],
    ).toEqual({ description: "Names it.", shownWhen: { key: "a.one", value: "never" } });
  });

  it("reads a condition on the default", () => {
    expect(
      parseSettingsPage(PAGE.replace("is `never`.", "is `ask`.")).map(({ shownWhen }) => shownWhen),
    ).toEqual([undefined, { key: "a.one", value: "ask" }]);
  });

  it.each([
    ["an unreadable heading", "### `a.one`", "### a.one", "cannot read the heading"],
    ["an unreadable bullet", "- `never`\n", "- never\n", "cannot read the bullet"],
    ["a comma-list bullet", "- `never`\n", "- `never`, `x`\n", "cannot read the bullet"],
    ["a bullet after the prose", "Prose after the bullets.", "- x", "cannot read the bullet"],
    [
      "a second free-text bullet",
      "`Other model`)\n",
      "`Other model`)\n- Any text (default: `x`)\n",
      "cannot read the bullet",
    ],
    ["free text with a value", "`Other model`)\n", "`Other model`)\n- `x`\n", "mixes free text"],
    [
      "a condition not last in the summary",
      "is `never`.",
      "is `never`. Then more.",
      "cannot read the condition",
    ],
    [
      "a condition in another wording",
      "Applies only when",
      "Applies when",
      "cannot read the condition",
    ],
    [
      "a condition after the bullets",
      "Prose after the bullets.",
      "Applies only when `b.two` is `x`.",
      "cannot read the condition",
    ],
    ["a missing summary", "Does one. Over two lines.\n\n", "", "has no summary"],
    [
      "a summary that runs into the bullets",
      "Over two lines.\n\n",
      "Over two lines.\n",
      "runs into the bullets",
    ],
    [
      "a wrapped condition after the bullets",
      "Prose after the bullets.",
      "Applies only\nwhen `b.two` is `x`.",
      "cannot read the condition in a.one: Applies only when `b.two` is `x`.",
    ],
    [
      "an indented continuation of a bullet",
      "- `ask` (default)\n",
      "- `ask`\n  (default)\n",
      "a bullet continues onto the next line",
    ],
    [
      "a continued comma list",
      "- `never`\n",
      "- `never`,\n  `x`\n",
      "a bullet continues onto the next line",
    ],
    [
      "a continued free-text bullet",
      "`Other model`)\n",
      "`Other model`)\n  and more\n",
      "a bullet continues onto the next line",
    ],
    ["a duplicate key", "### `b.two`", "### `a.one`", "the key is listed twice"],
    ["a duplicate value", "- `never`\n", "- `always`\n", "a value is listed twice"],
    ["a default listed as a value", "- `never`\n", "- `ask`\n", "a value is listed twice"],
    ["no default", "- `ask` (default)\n", "", "exactly one default"],
    ["two defaults", "- `never`\n", "- `never` (default)\n", "exactly one default"],
    ["a condition on an unknown key", "`a.one` is", "`c.three` is", "unknown key"],
    [
      "a condition on a value the key cannot take",
      "is `never`.",
      "is `sometimes`.",
      "which it cannot be",
    ],
  ])("refuses %s", (_, from, to, error) => {
    expect(PAGE).toContain(from);
    expect(() => parseSettingsPage(PAGE.replace(from, to))).toThrow(error);
  });

  it("refuses a page with no settings", () => {
    expect(() => parseSettingsPage("# Settings\n")).toThrow("no settings");
  });

  it("matches docs/settings.md to settings-catalog.md", () => {
    const catalog = parseCatalog(
      readFileSync(new URL("./settings-catalog.md", import.meta.url), "utf8"),
    );
    const docs = parseSettingsPage(
      readFileSync(new URL("../docs/settings.md", import.meta.url), "utf8"),
    );

    expect(catalog).toMatchObject({ isParsed: true });
    if (!catalog.isParsed) {
      return;
    }
    expect(new Set(docs.map(({ key }) => key))).toEqual(
      new Set(catalog.settings.map(({ key }) => key)),
    );
    for (const expected of catalog.settings) {
      const setting = docs.find(({ key }) => key === expected.key)!;
      expect(setting.defaultValue, expected.key).toBe(expected.defaultValue);
      expect(new Set(setting.values), expected.key).toEqual(new Set(expected.values));
      expect(setting.isText, expected.key).toBe(expected.isText);
      expect(setting.shownWhen, expected.key).toEqual(expected.shownWhen);
    }
  });
});
