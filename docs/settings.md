# Graft settings

[Find a setting](#find-a-setting) · [Fewer questions](#fewer-questions) · [Check which value applies](#how-settings-combine)

## Change a setting

Run [`/graft-settings`](./commands.md#graft-settings) in Claude Code. Choose your defaults, a folder or a single repo, then change the setting. Graft saves each change to `~/.my-graft/graft-settings.json`, commits it and pushes it to your private repo.

For example, set [`pr.state`](#prstate) to `ready` for one repo to skip the draft stage there. For a single task, add `raise a ready PR` to your request instead.

<details>
<summary>The settings pane won't save</summary>

Check that you can reach your private GitHub repo. Your copy at `~/.my-graft` needs to be on a version branch such as `v1` or `next` with no uncommitted or unpushed changes.

You can also edit `~/.my-graft/graft-settings.json` by hand, then commit and push it. For example, to change your default PR state, merge this into the file.

```json
{ "pr": { "state": "ready" } }
```

</details>

## Find a setting

| What you want to change             | Setting                                                      | Default   | Other values                        |
| ----------------------------------- | ------------------------------------------------------------ | --------- | ----------------------------------- |
| Model used for reviews              | [`common.reviewerModel`](#commonreviewermodel)               | `opus`    | `fable`, `sonnet`                   |
| Routine decisions                   | [`common.routineQuestions`](#commonroutinequestions)         | `ask`     | `auto`                              |
| Questions per round                 | [`plan.questionsPerRound`](#planquestionsperround)           | `3`       | `1`, `2`, `4`                       |
| Questions with a recommendation     | [`plan.clearQuestions`](#planclearquestions)                 | `ask`     | `default`                           |
| Final planning or research question | [`plan.finishQuestion`](#planfinishquestion)                 | `ask`     | `skip`                              |
| Where to save work outside a repo   | [`plan.outsideRepoPlans`](#planoutsiderepoplans)             | `ask`     | `always`, `here`, `never`           |
| Which research leads to follow      | [`research.steer`](#researchsteer)                           | `ask`     | `auto`                              |
| Uncommitted changes in experiments  | [`research.uncommittedChanges`](#researchuncommittedchanges) | `ask`     | `always`, `never`                   |
| Research report on claude.ai        | [`research.artifact`](#researchartifact)                     | `false`   | `true`                              |
| Roadmap issues on GitHub            | [`roadmap.publish`](#roadmappublish)                         | `local`   | `github`                            |
| New pull requests                   | [`pr.state`](#prstate)                                       | `draft`   | `ready`                             |
| When to apply review comments       | [`diff.comments`](#diffcomments)                             | `batch`   | `auto`                              |
| Approval before merging updates     | [`update.mode`](#updatemode)                                 | `ask`     | `auto`                              |
| Update notices                      | [`update.notify`](#updatenotify)                             | `session` | `daily`, `sha`, `persistent`, `off` |

## Fewer questions

Start with the decisions you're comfortable handing over. Graft tells you what it chose.

- **Skip routine questions.** Set [`common.routineQuestions`](#commonroutinequestions) to `auto`.
- **Accept clear recommendations.** Set [`plan.clearQuestions`](#planclearquestions) to `default`. Graft still asks about risky changes.
- **Let research continue on its own.** Set [`research.steer`](#researchsteer) to `auto`.
- **Skip the final question.** Set [`plan.finishQuestion`](#planfinishquestion) to `skip`.

Want one question at a time? Set [`plan.questionsPerRound`](#planquestionsperround) to `1`. Graft spreads the questions across more rounds.

You can also choose where to [save plans outside a repo](#planoutsiderepoplans), whether to [include uncommitted changes](#researchuncommittedchanges), and when to [apply comments](#diffcomments) or [merge updates](#updatemode).

For fewer questions on a single task, use [`/graft:yolo`](./commands.md#graftyolo). It asks only when the request is unclear.

## General

### `common.reviewerModel`

Choose the model for reviewer agents. A model named in the command takes precedence.

- `opus` (default): use Opus.
- `fable`: use Fable.
- `sonnet`: use Sonnet.

### `common.routineQuestions`

Decide who handles routine choices, such as linking an issue or ignoring `.claude/graft/` in Git.

- `ask` (default): ask you.
- `auto`: take the recommended answer and tell you.

## Plan and research

### `plan.questionsPerRound`

Limit how many questions [`/graft:plan`](./commands.md#graftplan) and [`/graft:research`](./commands.md#graftresearch) ask at once.

- `3` (default): up to three.
- `1`: one at a time.
- `2`: up to two.
- `4`: up to four.

### `plan.clearQuestions`

Choose how planning handles a question with a recommended answer.

- `ask` (default): show the recommendation and let you decide.
- `default`: record the recommendation in the plan's **Decisions** section.

Graft still asks about risky changes, naming and wording, and [checks that affect something outside the repo](./commands.md#checks).

### `plan.finishQuestion`

Control the last question in planning and research.

- `ask` (default): let you choose whether to continue or finish.
- `skip`: planning takes the recommended option. Research concludes with a full or partial answer and lists open questions.

### `plan.outsideRepoPlans`

Choose where planning and research save files when you start outside a repo without naming a file.

- `ask` (default): ask whether to save in `~/.my-graft`.
- `always`: save in `~/.my-graft/.claude/graft/`.
- `here`: save in the current folder's `.claude/graft/` and [work across repos](./workspaces.md).
- `never`: stop.

Set `here` in the parent folder's `.claude/graft-settings.json`.

### `research.steer`

Choose who decides which leads to follow after each round of research.

- `ask` (default): let you pick the leads.
- `auto`: follow the recommended leads.

### `research.uncommittedChanges`

Choose which code research experiments use when you have uncommitted changes.

- `ask` (default): ask once per run.
- `always`: include your uncommitted changes.
- `never`: use the last commit.

### `research.artifact`

Choose where to read the research report.

- `false` (default): save the Markdown report locally.
- `true`: also publish a private claude.ai artifact.

### `roadmap.publish`

Choose how to share a [roadmap](./commands.md#graftroadmap). Keep editing the local plans in either mode.

- `local` (default): save the plan files only.
- `github`: also publish a parent issue with one sub-issue per child plan.

## Pull requests and review

### `pr.state`

Choose how new pull requests open. An explicit request takes precedence. [`/graft:yolo`](./commands.md#graftyolo) uses `ready` unless you specify a state.

- `draft` (default): open a draft PR.
- `ready`: open the PR ready for review.

### `diff.comments`

Choose when [`/graft:diff`](./commands.md#graftdiff) acts on comments you send to Claude.

- `batch` (default): reply in each thread and wait for your go-ahead or **Finish review** before editing.
- `auto`: apply each comment as it arrives and republish the diff.

## Updates

### `update.mode`

Choose whether [`/graft:update`](./commands.md#graftupdate) asks before merging updates to your current version. Graft always asks before upgrading to a new version.

- `ask` (default): show what's new and wait for approval.
- `auto`: merge straight away.

### `update.notify`

Set this at the top level of `~/.my-graft/graft-settings.json`. Folder and repo overrides have no effect.

- `session` (default): show a notice at each session start while updates are available.
- `daily`: show at most one notice per day.
- `sha`: show one notice per new upstream commit.
- `persistent`: keep a notice in the status line until you update.
- `off`: stop checking for updates and new versions.

<details>
<summary>When Graft checks for updates</summary>

Graft checks at session start, at most once a day after a successful check. It reads the upstream branches without changing your clone. A new version gets a separate notice unless notifications are off.

Graft skips the check in non-interactive sessions, on unrecognised branches, without an `upstream` remote or with `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` set. After a failure, the retry delay starts at one hour and doubles up to a day.

On `main`, Graft checks only for newer versions. On [`next`](./commands.md#following-next), you may see a notice for a version your copy has already passed.

</details>

## How settings combine

From your project folder, run this to see each setting's effective `value` and `source`.

```bash
node ~/.my-graft/skills/settings.ts "$PWD" --explain
```

**The last valid value wins.** Graft reads each setting in this order.

1. Graft's built-in default.
2. Your default in `~/.my-graft/graft-settings.json`.
3. Path overrides in that file, from the broadest folder to the exact repo.
4. The project's shared `.claude/graft-settings.json`.
5. Your `.claude/graft-settings.local.json` in that project. Keep it out of Git.

Edit the two project files by hand. They accept settings only. Put path overrides in `~/.my-graft/graft-settings.json`.

<details>
<summary>Open ready PRs under ~/work, except in one repo</summary>

In `~/.my-graft/graft-settings.json`, set `ready` for the folder and `draft` for the billing repo.

```json
{
  "pr": { "state": "draft" },
  "~/work/*": { "overrides": { "pr": { "state": "ready" } } },
  "~/work/billing": { "overrides": { "pr": { "state": "draft" } } }
}
```

Paths start with `/`, `~` or a drive letter. Use forward slashes on Windows (`C:/work/*`). A linked worktree uses the main checkout's path for overrides and its own project files.

</details>

When [working across repos](./workspaces.md), `/graft:orchestrate` reads `common.reviewerModel` and `pr.state` from each repo and the other settings from the parent folder.

If a value looks wrong, see [Troubleshooting](./troubleshooting.md#a-setting-has-the-wrong-value).
