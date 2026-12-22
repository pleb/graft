# Graft settings

Settings change how Graft's commands behave. To make Graft ask fewer questions, see [Fewer questions](#fewer-questions). When a setting lets Graft answer a question for you, it says what it picked.

## Change a setting

Run `/graft-settings` to open the settings pane. It sets your defaults, or overrides for one repo or folder, in `~/.my-graft/graft-settings.json` (your copy of Graft), then commits and pushes. It won't save when it can't reach your `my-graft` repo, or while `~/.my-graft` has uncommitted or unpushed changes or isn't on a version branch (`next`, or `v1`, `v2` and so on).

You can also edit that file yourself, then commit and push it. Settings nest by command, so `pr.state` is written `{ "pr": { "state": "ready" } }`. To see each setting's value in a repo and which file set it:

```bash
node ~/.my-graft/skills/settings.ts <repo path> --explain
```

A setting is removed, or its default changed, only in a new version of Graft. [`/graft:update`](./commands.md#graftupdate) shows you what a new version changes and asks before it upgrades you. If you follow `next`, the version being prepared, those changes can arrive in an ordinary update.

## Fewer questions

These settings remove questions Graft asks. Opting in trades questions for risk: for each, the agent decides instead and says what it chose.

- `plan.finishQuestion: skip` removes the Finish question, the last one `/graft:plan` and `/graft:research` ask before they wrap up.
- `plan.clearQuestions: default` removes the plan questions that have a clear recommendation.
- `research.steer: auto` removes the question of which threads to follow after each round of research.
- `common.routineQuestions: auto` removes routine questions, such as linking an issue, ignoring the Graft folder or setting up research worktrees.
- `plan.outsideRepoPlans: always` or `never` removes the question of whether to save plans and research outside a repo.
- `research.uncommittedChanges: always` or `never` removes the question of whether experiments run on your uncommitted changes.
- `update.mode: auto` removes the question before `/graft:update` merges.
- `diff.comments: auto` removes the go-ahead `/graft:diff` waits for before changing code.

For the fewest questions, use [`/graft:yolo`](./commands.md#graftyolo). It asks only when the request is unclear.

## General

### `common.reviewerModel`

The model the reviewer agents use when the command doesn't name one.

- `opus` (default)
- `fable`
- `sonnet`

### `common.routineQuestions`

Small housekeeping questions, such as whether an issue is Resolves or Related, whether to gitignore `.claude/graft/`, or how to set up research worktrees.

- `ask` (default)
- `auto`: take the recommended answer.

## Plan and research

### `plan.questionsPerRound`

The most questions `/graft:plan` and `/graft:research` ask at once.

- `1`
- `2`
- `3` (default)
- `4`

### `plan.clearQuestions`

Plan questions that have a clear recommendation.

- `ask` (default)
- `default`: record the recommendation as a decision in the plan. Plan still asks about risky parts (contracts, schemas, stored data, security, migrations), about naming, and before it allows a check that affects something outside the repo.

### `plan.finishQuestion`

The last question `/graft:plan` and `/graft:research` ask before they wrap up.

- `ask` (default)
- `skip`: plan takes the recommended option and lists the answers it chose in its report. Research stops once its findings answer the question, even partly, and lists what is still open.

### `plan.outsideRepoPlans`

Where `/graft:plan` and `/graft:research` save their files when you run them outside a repo without naming a file.

- `ask` (default): ask whether to use `~/.my-graft`.
- `always`: `~/.my-graft/.claude/graft/`.
- `here`: this folder's `.claude/graft/`, working across the repos under it ([Working across repos](../README.md#working-across-repos)). Set it in the folder's `.claude/graft-settings.json`.
- `never`: stop.

### `roadmap.publish`

Whether `/graft:roadmap` also publishes its plans to GitHub when the command doesn't say.

- `local` (default): plan files only.
- `github`: also a parent GitHub issue with one sub-issue per child plan, as [`/graft:roadmap`](./commands.md#graftroadmap) describes.

### `research.steer`

Choosing which leads `/graft:research` follows after each round of agents.

- `ask` (default)
- `auto`: follow the ones it recommends.

### `research.uncommittedChanges`

What `/graft:research` experiments run on when you have uncommitted changes.

- `ask` (default): ask once per run.
- `always`: your changes.
- `never`: the last commit.

### `research.artifact`

Publishing the `/graft:research` report as a private claude.ai artifact as well as Markdown.

- `false` (default)
- `true`

## Orchestrate

### `orchestrate.finishedPlan`

What happens to a finished Graft plan that git doesn't track and that isn't already archived in `~/.my-graft`.

- `leave` (default)
- `archive`: move it to `~/.my-graft/.claude/graft/plans/<repo>/`, on this machine only.
- `delete`

## Pull requests and review

### `pr.state`

The state `/graft:pr` opens a new PR in when the command doesn't name one.

- `draft` (default)
- `ready`

### `diff.comments`

How `/graft:diff` handles your comments when the command doesn't name a mode.

- `batch` (default): reply in each thread, and change code when you give the go-ahead or press Finish review.
- `auto`: apply each comment as it arrives and republish.

## Updates

### `update.mode`

Asking before `/graft:update` merges, when the command doesn't name a mode.

- `ask` (default)
- `auto`: merge straight away.

### `update.notify`

When Graft tells you your clone is behind upstream. A new version of Graft gets one notice of its own, unless this is `off`. Only the value at the top level of `~/.my-graft/graft-settings.json` counts, whatever `--explain` shows for a repo.

- `session` (default): a notice at each session start.
- `daily`: at most once a day.
- `sha`: once per new upstream commit.
- `persistent`: a status line until you update.
- `off`: never, and Graft doesn't check, for new versions either.

Graft checks at session start, at most once a day, with a read-only `git ls-remote` against the `upstream` remote of `~/.my-graft`: `pleb/graft`, or your organisation's [interstock](../README.md#interstocks). It looks at the version branch your clone is on and, unless that is `next`, for newer versions. On `main`, the line before `v1`, it looks only for newer versions. After a failed check it waits an hour, then two, four and so on, up to a day. It doesn't check in non-interactive runs, when `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is set, when there is no `upstream` remote, or when `~/.my-graft` is on any other branch.

## How settings combine

The top level of `~/.my-graft/graft-settings.json` holds your defaults. A path key overrides them for that repo, or, ending in `/*`, for that folder and every repo under it:

```json
{
  "pr": { "state": "draft" },
  "~/work/*": { "overrides": { "pr": { "state": "ready" } } },
  "/Users/me/oss/graft": { "overrides": { "plan": { "questionsPerRound": "4" } } }
}
```

Paths start with `/`, `~` or a drive letter. On Windows, use forward slashes (`C:/work/*`). Paths match the main checkout, so a linked worktree gets the same overrides.

A repo, or a folder outside one, can also hold `.claude/graft-settings.json` (shared) and `.claude/graft-settings.local.json` (yours; keep it out of git) at its top level. They hold settings, not paths, and you edit them by hand. A linked worktree reads its own copies.

When a setting is set in more than one place, the later one in this list wins:

1. Built-in defaults
2. The top level of `~/.my-graft/graft-settings.json`
3. Path overrides, broadest first, then the exact repo path
4. `.claude/graft-settings.json`
5. `.claude/graft-settings.local.json`

An invalid value is ignored, and the next valid one up the list applies. A file that isn't valid JSON, or isn't shaped like the example, stops Graft's commands until you fix it.

When `/graft:orchestrate` works across repos, it takes `common.reviewerModel` and `pr.state` from each repo and the rest from the folder.

`/graft:yolo` overrides several settings. It answers its own questions, asking only when the request is unclear, and opens PRs as ready unless you name a state.
