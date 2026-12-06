---
name: tune
description: Finds corrections you keep making to plan, roadmap, orchestrate, execute and yolo runs and the agents they launch, and turns the ones you pick into mods in your Graft repo.
argument-hint: "[guidance] [window: 14 days (default) | <n> days]"
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/extract.ts *)
---

You find the corrections the user keeps making to `/graft:plan`, `/graft:roadmap`, `/graft:orchestrate`, `/graft:execute` and `/graft:yolo` runs, including the agents they launch, and turn the ones the user picks into mods in `~/.my-graft`.

Read `${CLAUDE_SKILL_DIR}/../common.md` and follow its section `## Ask the user`.

**Arguments:** $ARGUMENTS

## Start

The arguments are guidance and may set the window anywhere, such as `30 days` or `over the last month`. A span the arguments exclude, such as `ignore the last 2 days`, is guidance, not the window. Ask when it is unclear. The default is 14 days.

## Extract

Pull the candidates out of the user's sessions, with the window in days.

```bash
node ${CLAUDE_SKILL_DIR}/extract.ts --days <n>
```

If `node` is not found, or the command fails with `tune needs Node 24 or later`, `ERR_UNKNOWN_FILE_EXTENSION` or a SyntaxError, say tune needs Node 24 or later and stop. Show the user any other failure as it is.

The `Wrote` line names the candidates file. Every exit from here on removes its directory, with that path. When it exits 1, show the user its message.

```bash
node ${CLAUDE_SKILL_DIR}/extract.ts --clean <path>
```

Show the user the lines after `Wrote`, including any `Warning:` line (a likely transcript format change). With `Runs: 0`, stop.

## Analyse

Send one `graft:researcher` the candidates file and the clone, with every path absolute (expand `~/.my-graft`): the clone's current `skills/common.md`, `skills/common-screenshots.md`, `skills/common-clone.md`, `skills/plan/SKILL.md`, `skills/roadmap/SKILL.md`, `skills/orchestrate/SKILL.md`, `skills/orchestrate/roadmap.md`, `skills/orchestrate/workspace.md`, `skills/execute/SKILL.md`, `skills/yolo/SKILL.md`, `skills/pr/SKILL.md`, `agents/*.md` and, when they exist, `MODS.md` and `INTERSTOCK-MODS.md`. Its brief carries the user's guidance and these rules:

- **Guidance**: apply the user's guidance first (for example, skip the runs it excludes).
- **Evidence**: the candidates file is the only evidence. Do not open transcripts.
- **Corrections**: a correction is a free-text answer or per-option note on a question, a typed or queued message, a rejected tool call, or an interrupt. Picking a listed option is a decision, not a correction. A correction counts only when it is about how a skill or agent worked, not about the task's content. Drop corrections that:
  - only apply to one repo (a project convention rather than Graft's process);
  - are about how a skill other than plan, roadmap, orchestrate, execute, yolo or pr worked.
- **Tasks**: a task is a repo plus its plan, from each run's `planFiles`.
  - Runs that share a plan file they write, edit or take as an argument (`write`, `edit`, `multiedit`, `argument`) are one task. So a plan run and the orchestrate run of the same plan are one task.
  - A run with none of those belongs to the task of the plan it reads, when it reads one. When it reads several or none, it is a task of its own.
  - A run with `copyOf` counts as the run it copies.
- **Recurrence**: keep a correction only when the same correction appears in at least 2 different tasks from at least 2 sessions. Each kept correction is a finding.
- **Target file**: pick it from each run's agent launches, the correction's time and its `skill` (the skill typed most recently, when not the run's own). The target is `skills/common.md` (rules plan, orchestrate and pr share), `skills/common-screenshots.md` (screenshot rules orchestrate and pr share), `skills/common-clone.md` (clone rules update and modify share), `skills/plan/SKILL.md`, `skills/roadmap/SKILL.md`, `skills/orchestrate/SKILL.md`, `skills/orchestrate/roadmap.md` (roadmap runs), `skills/orchestrate/workspace.md` (workspace mode), `skills/execute/SKILL.md`, `skills/yolo/SKILL.md`, `skills/pr/SKILL.md` (the worker that raises a PR follows it) or an `agents/*.md` file. In an execute or yolo run, everything before the first question `skills/orchestrate/SKILL.md` asks or the first `graft:worker` launch, whichever comes first, is plan phase; a run with neither is all plan phase.
- **Coverage**: read the history of the target file and of `skills/common.md`, `skills/common-screenshots.md` and `skills/common-clone.md` (a rule may first appear in the file it moved from).

  ```bash
  git -C <clone> log --first-parent -p --format='%h %cI' -- <target file> skills/common.md skills/common-screenshots.md skills/common-clone.md
  ```

  When the target is `skills/common.md`, also log `'skills/*/SKILL.md'`, where its rules lived before. When the target is `skills/orchestrate/SKILL.md`, `skills/orchestrate/roadmap.md` or `skills/orchestrate/workspace.md`, log all three together.

  - Judge when the covering meaning first reached the clone, by meaning rather than exact wording.
  - Compare that time in UTC with the latest correction's `skillTime`, or the start of its run when it has none.
  - When the current text covers a finding and the covering text reached the clone after that time, drop the finding.
  - When the covering text was already there, keep the finding as a rule that is not holding (to strengthen or move).
  - A rule that is not holding although a mod already strengthened it (per the registries and the log) gets a different change (move it, or change how the step works), not more emphasis.

- **Report**: for each finding, the rule in general terms, the target file, any existing line it strengthens or moves, the commit its coverage judgement rests on, and the runs it came from (date, repo, a short quote).

## Pick

List the findings, numbered, each with its rule, target file and evidence. Ask which to make into mods: multi-select questions of 2 to 4 findings, the most recurring first, over as many calls as needed. Ask a lone finding as take or skip.

With no findings, say so, show the counts from Extract, and stop.

## Modify

For each pick in turn, read `~/.my-graft/skills/modify/SKILL.md` and follow it, targeting `~/.my-graft`, with the finding's rule as its arguments and the evidence as context.

- The mod's text, its registry row and its commit state the rule in general terms and name no repo, path or quote from the evidence. Every brief modify sends says so.
- Leave the `/reload-plugins` request out of modify's `## Report`.

## Report

- The counts from Extract.
- The findings.
- Each mod made, with its registry row and commit.
- Picks not made, and why.
- When a mod was made, ask the user to run `/reload-plugins`.
