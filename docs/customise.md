# Customise Graft

Describe the change you want in plain language. Graft agrees the details with you before it edits your copy. Try one change at a time.

The prompts on this page are examples of changes you can ask for with [`/graft:modify`](./commands.md#graftmodify). Paste one into Claude Code as it is, or edit it first. Each prompt is a request, so Graft may ask you questions before it settles what to change.

Some behaviour already has a setting. Check [Graft settings](./settings.md) before you ask for a change.

## What happens to a change

In your own copy of Graft, `~/.my-graft`:

1. Graft asks what it needs to know, then shows you a plan. It doesn't edit anything until you approve the plan.
2. It makes the change, and two reviewers check it.
3. It records the change and your reason for it in `MODS.md`, which [`/graft:update`](./commands.md#graftupdate) reads to keep the change when you update.
4. It commits the change and pushes it to your `my-graft` repo on GitHub.
5. You load the change by running:

```text
/reload-plugins
```

A team copy works differently. When you start Claude Code in your clone of your team's [interstock](./interstocks.md#change-how-the-teams-graft-works), Graft records the change in `INTERSTOCK-MODS.md` and raises a pull request. The change lands once that pull request is merged.

## Change when Graft opens a PR

By default, orchestrate, execute and yolo open a pull request when they finish.

To skip it for one task, say so in the request. This doesn't change your copy of Graft, so the next task opens a PR as usual.

```text
/graft:execute add a dark mode toggle to the settings page, no PR
```

To stop opening PRs unless you ask, on every task from now on, change your copy:

```text
/graft:modify Only open a pull request when I ask for one.
```

Once you've approved the change and reloaded, try it. On your next run, check that Graft stops after the checks and report. When you want a PR, include that request in the command:

```text
/graft:execute add a dark mode toggle to the settings page, and raise a PR
```

This change is only about opening PRs. Other actions outside your repo keep their own rules. For example, Graft still pushes new commits to a PR that's already open unless you say `no PR`, and a check that sends a message still needs your permission.

It covers yolo and roadmaps too. To keep automatic PRs for those, use [the narrower version](#raise-prs-automatically-only-in-yolo-and-roadmaps) instead.

## Planning

### Plan for a rollback

Use this when a failed database change would be hard to reverse.

```text
/graft:modify When a plan changes a database schema, include a rollback strategy and explain how to verify it.
```

## Implementation

### Reproduce a bug before fixing it

Use this when you want evidence that a fix addresses the bug you reported.

```text
/graft:modify For bug fixes, have the worker reproduce the bug with a failing test before changing the implementation. If it cannot reproduce the bug, report what it tried.
```

## Review

### Question new dependencies

Use this when you want to keep a project's dependency list short.

```text
/graft:modify When a change adds a dependency, have the reviewer check whether an existing dependency already covers the use case. Ask it to name the alternative and show how it fits.
```

## Testing

Manual checks are the hands-on checks a plan lists, such as trying a page in a browser. Graft runs the ones it can and lists the rest in its report. Automated checks are commands, such as tests.

A check of either kind that affects something outside the repo, such as sending a message or writing to a shared database, runs only with your permission. The prompts below don't give that permission.

### Leave some Manual checks to me

Use this when Graft can run a check but you'd rather judge the result yourself. It adds to the checks Graft already leaves for you.

```text
/graft:modify Also leave these checks for me: visual checks of layout, colour and typography, even when you can capture the screen, and any Manual check of the checkout page. List them in the report. A check that affects anything outside the repo still needs my permission.
```

### Never run Manual checks

Use this when you want to do all the hands-on checking. It covers yolo as well.

```text
/graft:modify The agent never runs a plan's Manual checks. It runs only Automated checks, such as tests, and lists every Manual check in Report.
```

### Pause for Manual checks

Use this when you want to try each milestone before Graft builds the next. By default, Graft doesn't pause; it lists the checks left for you in its report.

```text
/graft:modify After each milestone with Manual checks left for me, pause until I report the result. /graft:yolo doesn't pause; it lists those checks in Report.
```

### Ask how to handle Manual checks

Use this when you want to choose for each run whether Graft pauses for the checks left for you or lists them in its report.

```text
/graft:modify When a plan has Manual checks left for me, /graft:orchestrate asks at the start whether to pause after each milestone that has them or list them in Report, unless the plan already says which. /graft:yolo doesn't ask; it lists them in Report.
```

## Pull requests

### Add a testing guide

Use this when someone else tests your changes from the PR.

```text
/graft:modify Include a testing guide in each PR description. Give our QA team the steps to try and the expected result for each user-visible change.
```

If your repo has a PR template, Graft follows its sections exactly, so agree where the guide goes.

### Raise PRs automatically only in yolo and roadmaps

Use this when you want to ask for most PRs yourself, but still want yolo and roadmaps to open theirs. It also limits screenshots: outside yolo and roadmaps, PRs get them only when you ask.

```text
/graft:modify Only /graft:yolo and a roadmap's children get PRs without being asked. Otherwise, /graft:orchestrate and /graft:execute raise one only when the plan or I ask for it. Except in /graft:yolo and a roadmap's children, PRs, including one from a direct /graft:pr, get screenshots only when I ask for them.
```

## Finished plans

By default, Graft leaves finished plans, roadmap folders and screenshots where they are.

### Delete finished plans

Use this when you don't need a plan once the work is done. A deleted plan can't be recovered from git.

```text
/graft:modify At the end of a run, delete a plan file and its screenshots once every milestone is done and any PR is raised. Leave a roadmap's child plans in its folder. Delete the folder and its screenshots once every child has merged and the end-to-end checks pass. Never delete a plan git tracks, or a backup of a plan.
```

### Back up finished plans

Use this when you want to keep finished plans, but not among the ones you're still working on.

To move them to your home folder, on this machine only:

```text
/graft:modify At the end of a run, move a plan file and its screenshots to ~/.my-graft/.claude/graft/plans/<repo>/ once every milestone is done and any PR is raised. Leave a roadmap's child plans in its folder. Move the folder and its screenshots there once every child has merged and the end-to-end checks pass. <repo> is the name of the repo's main folder, even in a linked worktree. Never move a plan git tracks or one that is already a backup, and never overwrite a backup: add -2, -3 and so on to the name.
```

To keep them in the repo they belong to:

```text
/graft:modify At the end of a run, move a plan file and its screenshots to .claude/graft/archive/ in the same repo once every milestone is done and any PR is raised. Leave a roadmap's child plans in its folder. Move the folder and its screenshots there once every child has merged and the end-to-end checks pass. Never move a plan git tracks or one that is already a backup, and never overwrite a backup: add -2, -3 and so on to the name.
```

## Personal preferences

### Answer one planning question at a time

Use this when a group of questions is too much at once. It's an existing setting, so you don't need `/graft:modify`. Open the settings pane:

```text
/graft-settings
```

Leave **Scope** on **Defaults** and set `plan.questionsPerRound` to `1`. Graft saves the setting and pushes it to your `my-graft` repo. The next time you plan or research, it asks one question at a time.

To use a different value in one repo, see [`plan.questionsPerRound`](./settings.md#planquestionsperround) and [Change a setting](./settings.md#change-a-setting).

### Start the diff file list flat

Use this when you prefer a plain list of files to a tree. New [`/graft:diff`](./commands.md#graftdiff) pages start with the tree.

```text
/graft:modify New /graft:diff pages start with the flat file list.
```

## Change your mind

Find the change in `MODS.md` and describe what you want Graft to do differently. The file is in `~/.my-graft`.

To narrow the testing guide above:

```text
/graft:modify Revise my PR testing guide so it only appears when a change affects the UI.
```

To stop adding it:

```text
/graft:modify Stop adding the testing guide to PR descriptions, and update its entry in MODS.md to match.
```

Check the proposed changes before you approve them. They should cover the instructions that add the guide as well as the entry in `MODS.md`. Deleting a row from `MODS.md` yourself removes the record, but Graft keeps behaving the same way.

If you keep correcting Graft in the same way, [`/graft:tune`](./commands.md#grafttune) finds those corrections in your recent runs and lets you choose which to turn into changes.

Back to the [README](../README.md).
