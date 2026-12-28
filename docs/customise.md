# Customise Graft

![Add instructions to a single task, use /graft-settings for a built-in preference or use /graft:modify for a new rule. Approve the plan before Graft edits your copy. Two agents review the change before Graft pushes it. Graft uses MODS.md to preserve the rule during updates. Ask /graft:modify to revise it and run /reload-plugins after each change.](./assets/customise.svg)

## Topics

[Pull requests](#pull-requests) · [Planning and development](#planning-and-development) · [Testing](#testing) · [Finished plans](#finished-plans) · [Personal preferences](#personal-preferences) · [Change your mind](#change-your-mind) · [Interstocks](#interstocks)

Pick an example and paste the prompt into Claude Code. Edit it to suit your project.

## Pull requests

[When to open a PR](#change-when-graft-opens-a-pr) · [Testing guide](#add-a-testing-guide) · [Automatic PRs for yolo and roadmaps](#raise-prs-automatically-only-in-yolo-and-roadmaps)

### Change when Graft opens a PR

For one task, add `no PR` to your request.

```text
/graft:execute Add a PDF download to the invoice page, no PR
```

To make that the default across all workflows, including yolo and roadmaps, use this prompt.

```text
/graft:modify Only open a pull request when I ask for one.
```

After you approve the plan and run `/reload-plugins`, try a task without mentioning a PR. Graft should stop after the checks and report. When you want a PR, ask for it.

```text
/graft:execute Add a date filter to the invoice history and open a PR.
```

Graft still pushes commits to an existing PR unless you say `no PR`.

### Add a testing guide

```text
/graft:modify Include a testing guide in each PR description. Give our QA team the steps to try and the expected result for each user-visible change.
```

If your repo has a PR template, tell Graft which section should contain the guide.

### Raise PRs automatically only in yolo and roadmaps

```text
/graft:modify Open PRs automatically for /graft:yolo and roadmap children. For /graft:execute and /graft:orchestrate outside roadmaps, only open a PR when the plan or I ask for one. Outside yolo and roadmaps, include screenshots only when I ask, even with /graft:pr.
```

## Planning and development

[Plan a rollback](#plan-for-a-rollback) · [Reproduce a bug](#reproduce-a-bug-before-fixing-it) · [Review dependencies](#question-new-dependencies)

### Plan for a rollback

```text
/graft:modify When a plan changes a database schema, include a rollback strategy and explain how to verify it.
```

### Reproduce a bug before fixing it

```text
/graft:modify For bug fixes, have the worker reproduce the bug with a failing test before changing the implementation. If it cannot reproduce the bug, report what it tried.
```

### Question new dependencies

```text
/graft:modify When a change adds a dependency, have the reviewer check whether an existing dependency already covers the use case. Ask it to name the alternative and show how it fits.
```

## Testing

[Leave some checks to me](#leave-some-manual-checks-to-me) · [Leave all manual checks to me](#never-run-manual-checks) · [Pause between milestones](#pause-for-manual-checks) · [Ask each time](#ask-how-to-handle-manual-checks)

Graft runs the hands-on checks it can and lists the rest in its report. [Checks that affect external systems](./commands.md#checks) still need your permission.

### Leave some manual checks to me

```text
/graft:modify Leave visual checks of layout, colour and typography to me, along with all manual checks of the checkout page. List them in the report even if you could run them yourself.
```

### Never run manual checks

```text
/graft:modify Run only automated checks, including in /graft:yolo. List every manual check in the report for me to run.
```

### Pause for manual checks

```text
/graft:modify After each milestone with manual checks left for me, pause until I report the result. In /graft:yolo, list them in the report without pausing.
```

### Ask how to handle manual checks

```text
/graft:modify When a plan leaves manual checks for me, have /graft:orchestrate ask at the start whether to pause after each affected milestone or list the checks in the report. Skip the question if the plan already says which. In /graft:yolo, just list them.
```

## Finished plans

[Back up](#back-up-finished-plans) · [Delete](#delete-finished-plans)

Graft leaves finished plans, roadmap folders and screenshots in place by default.

### Back up finished plans

**In your home folder on this machine**

```text
/graft:modify At the end of a run, move a plan file and its screenshots to ~/.my-graft/.claude/graft/plans/<repo>/ once every milestone is done and any PR is raised. Leave a roadmap's child plans in its folder. Move the folder and its screenshots there once every child has merged and the end-to-end checks pass. <repo> is the name of the repo's main folder, even in a linked worktree. Never move a plan git tracks or one that is already a backup, and never overwrite a backup: add -2, -3 and so on to the name.
```

**In the project repo**

```text
/graft:modify At the end of a run, move a plan file and its screenshots to .claude/graft/archive/ in the same repo once every milestone is done and any PR is raised. Leave a roadmap's child plans in its folder. Move the folder and its screenshots there once every child has merged and the end-to-end checks pass. Never move a plan git tracks or one that is already a backup, and never overwrite a backup: add -2, -3 and so on to the name.
```

### Delete finished plans

Git can't recover deleted plans it never tracked.

```text
/graft:modify At the end of a run, delete a plan file and its screenshots once every milestone is done and any PR is raised. Leave a roadmap's child plans in its folder. Delete the folder and its screenshots once every child has merged and the end-to-end checks pass. Never delete a plan git tracks, or a backup of a plan.
```

## Personal preferences

[One question at a time](#answer-one-planning-question-at-a-time) · [Flat file list](#start-the-diff-file-list-flat)

### Answer one planning question at a time

```text
/graft-settings
```

Set [`plan.questionsPerRound`](./settings.md#planquestionsperround) to `1` in [your defaults or a single repo](./settings.md#change-a-setting). This applies to planning and research.

### Start the diff file list flat

```text
/graft:modify New /graft:diff pages start with the flat file list.
```

## Change your mind

[Revise a rule](#revise-a-rule) · [Remove a rule](#remove-a-rule)

### Revise a rule

```text
/graft:modify Only include the testing guide in PRs that change the UI.
```

### Remove a rule

```text
/graft:modify Stop adding the testing guide to PR descriptions and update MODS.md to match.
```

Deleting a row from `~/.my-graft/MODS.md` alone leaves the instructions in place.

If you keep making the same corrections, [`/graft:tune`](./commands.md#grafttune) finds them in recent runs and lets you choose which ones to keep.

## Interstocks

![Start Claude Code in your project to change your private copy or in the interstock repo to change Graft for your team. After approval and review, Graft records personal changes in MODS.md and pushes them to your repo. Shared changes go in INTERSTOCK-MODS.md and a pull request. After it merges, teammates run /graft:update.](./assets/customise-team.svg)

[Set up a team copy](./interstocks.md#set-up-the-team-copy) · [Join a team](./interstocks.md#join-a-team) · [Maintain the team copy](./interstocks.md#maintain-the-team-copy)
