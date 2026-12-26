# Graft commands

Every Graft command, with its arguments. In each signature, square brackets mark an optional argument, `|` separates the choices, and `(default)` marks the one used when you give none. Arguments are free text, and Graft picks out the issues and reviewer model wherever they appear, so `/graft:plan add a dark mode #12 sonnet` names a topic, an issue and a reviewer model.

Your clone is `~/.my-graft`, the local copy of your private `my-graft` repo that Claude Code loads Graft from.

[Shared arguments](#shared-arguments) explains the issues and reviewer model arguments that several commands take.

**Plan and build**

- [`/graft:research`](#graftresearch): investigate a question before planning
- [`/graft:plan`](#graftplan): write a plan with you
- [`/graft:roadmap`](#graftroadmap): plan work too big for one plan as a roadmap of child plans
- [`/graft:orchestrate`](#graftorchestrate): build a plan with agents, reviewed as it goes
- [`/graft:execute`](#graftexecute): plan and build in one run
- [`/graft:yolo`](#graftyolo): plan, build and raise a PR, asking only when unclear

**Review and ship**

- [`/graft:diff`](#graftdiff): comment on your branch's changes line by line
- [`/graft:pr`](#graftpr): raise or update a pull request
- [`/graft:review`](#graftreview): review a pull request or your branch

**Change and update your copy**

- [`/graft:update`](#graftupdate): merge upstream changes into your clone
- [`/graft:modify`](#graftmodify): change your copy of Graft
- [`/graft:tune`](#grafttune): find mods from corrections you repeat

**Settings and removal**

- [`/graft-settings`](#graft-settings): edit settings in a pane
- [`/graft:uninstall`](#graftuninstall): remove Graft

## Shared arguments

`[issues]` takes GitHub issues as `#N`, `owner/repo#N` or an issue URL. Graft reads each one and links it as Resolves (the work closes it) or Related (linked only). A pull request raised later carries a `Resolves` line for each open Resolves issue.

`[reviewer model]` picks the model for the reviewer agents: `fable`, `opus` or `sonnet`. Without one, Graft uses [`common.reviewerModel`](./settings.md#commonreviewermodel), which defaults to `opus`.

## Plan and build

### /graft:research

```text
/graft:research [research path | research name | question] [issues] [reviewer model: sonnet | opus (default) | fable]
```

Investigates a question with you before anything is planned, and never changes code. Researcher agents read code and sources, experimenter agents run code in throwaway git worktrees, and an adversarial reviewer challenges what they found before the research concludes. The report is written to `.claude/graft/research/<name>/report.md` as the research goes. Pass its name to `/graft:plan` or `/graft:execute` to plan from it, or pass it back to `/graft:research` to continue.

```text
/graft:research which testing framework should we use? compare maintainability, speed and ecosystem
```

### /graft:plan

```text
/graft:plan [plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable]
```

Works out a plan with you, starting from a one-line topic, a full spec or a research report. Graft reads the code the request touches and asks questions in rounds until the approach is settled, then writes it to `.claude/graft/plans/<name>.md` in the repo, split into milestones (steps small enough to build and check one at a time). The first time, it asks whether git should ignore that folder. Name an existing plan to revise it. When you describe how screenshots should be taken, the plan records it, and that guides the screenshots `/graft:orchestrate` takes for the PR. When a check would affect something outside the repo, it asks whether to allow it once and records your answer.

```text
/graft:plan deployment of the static site under /web to an azure static website using bicep
```

### /graft:roadmap

```text
/graft:roadmap [roadmap name | plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable] [publish: local (default) | github]
```

Plans work too big for one plan, working with you as `/graft:plan` does. It never changes code. It writes a parent plan to `.claude/graft/plans/<name>/roadmap.md` and one plan per child beside it, each child able to merge and be tested on its own. The parent lists the children in run order, the contracts they share, and the end-to-end checks to run once every child has merged. Children that change the same repo stack on each other in run order.

Ask it to research first and it runs `/graft:research` before planning. Across repos, run it from the folder that holds them, with [`plan.outsideRepoPlans`](./settings.md#planoutsiderepoplans) set to `here`.

Name a roadmap, or one child as `<roadmap>/<child>`, to revise it. A change to a built child becomes new milestones on the child that owns the code. A new feature, or new work on a merged child, becomes a new child.

With `github` in the arguments, or [`roadmap.publish`](./settings.md#roadmappublish) set to `github`, it also publishes the plans as a parent issue (the first issue you name, or a new one) with one sub-issue per child, linked by blocked-by. A parent issue you name keeps its text, with the roadmap in a marked section at its end. Each publish rewrites the issues from the plan files, so edit the plans, not the issues. Publishing needs `gh` 2.94.0 or later.

```text
/graft:roadmap align the mobile app with the new web designs #42 github
```

### /graft:orchestrate

```text
/graft:orchestrate [plan path | plan name | task] [issues] [reviewer model: sonnet | opus (default) | fable]
```

Builds a finished plan, or a task list you give it, on a branch, reviews the changes and raises a pull request for each GitHub repo it changed.

Run `/clear` between `/graft:plan` and `/graft:orchestrate`, so the build starts with an empty context. Then name the plan:

```text
/graft:orchestrate dark-mode
```

To build it without a pull request:

```text
/graft:orchestrate dark-mode no PR
```

To open the pull request as ready for review and link the issue it closes:

```text
/graft:orchestrate dark-mode raise a ready PR that resolves #42
```

#### Branches and commits

- When you start on the default branch, or on the base the plan records, Graft creates a feature branch. On any other branch, it stays there.
- When the plan records a base branch for a repo, the feature branch starts from that base and saves it, so `/graft:pr` opens the PR against it. If you're on a branch that doesn't include that base, Graft asks what to do.
- A worker agent implements each milestone and Graft commits it.

#### Reviews

A reviewer checks each batch of changes. An adversarial reviewer joins risky reviews. By the end, both reviewers have covered the milestone changes.

Graft commits a milestone before it's reviewed. It starts a review once the unreviewed changes are substantial, or before it builds on a risky one. A change is risky when it affects a contract, a schema, stored data, security, or existing code that something outside the plan calls. Review fixes get their own commits.

Once the milestones are built, comment and docs editors tidy the branch. A final review then covers every commit that hasn't been reviewed, the tidying included. Graft checks the fixes from that last review itself.

#### Checks

After the reviews, Graft runs the repo's tests and other checks on the result. An agent runs each of the plan's manual checks (its hands-on checks) that it can, and the report lists the rest for you. You can also [choose which checks to run yourself](./customise.md#leave-some-manual-checks-to-me).

A check that affects something outside the repo, such as sending a message, deploying or writing to a shared database, runs only when the plan records your permission or you give it in the arguments, naming the target and the action. Permission covers one attempt, recorded in `.claude/graft/external-checks.md`. Without it, the report lists the check for you. Graft asks before another attempt unless you give new permission. A check whose last attempt failed is flagged in the report and the pull request.

#### Pull requests

What Graft pushes depends on the repo and what you ask for:

- **No open PR on the branch.** Graft pushes the branch and opens a PR, as a draft unless you ask for a ready one or change [`pr.state`](./settings.md#prstate).
- **An open PR on the branch.** Graft pushes the new commits, or pushes them and rewrites the PR's title and body. It asks when it can't tell which. The PR stays draft or ready unless you name a state. When its base differs from the one the plan records, Graft asks before changing it.
- **You say `no PR`,** or the plan records that you don't want one. Graft doesn't open a PR, and the commits stay on your machine. If the branch already has an open PR, Graft leaves it alone unless you say to push. Roadmaps [work differently](#roadmaps).
- **No GitHub remote.** Graft doesn't push that repo or raise a PR for it, and the report says so.
- **Several repos.** Each repo gets its own PR, linked to the others. See [Work across repos](./workspaces.md).

You can add other guidance for the PR to the arguments. The PR includes screenshots when the work changes a UI Graft can capture. Before and after shots of the same screen sit side by side in a table.

#### Roadmaps

Name a roadmap from [`/graft:roadmap`](#graftroadmap) and Graft builds the children as stacked PRs. [I need several pull requests](./workflows.md#i-need-several-pull-requests) walks through one.

Before the build:

- The roadmap's folder must be ignored by git or outside a repo.
- Each repo needs a GitHub remote. Graft reports a repo without one, and a child that changes only that repo never counts as built.
- At the start it asks how to move between children: ask at each checkpoint, continue automatically, or let the agent choose where to stop.
- Name one child as `<roadmap>/<child>` to run only that child. A child you stopped part-way carries on from the milestones it already holds.

During the build:

- Each child's `<roadmap>/<child>` branch starts from the branch of the previous unmerged child that changes the same repo, so no child waits for a merge.
- A child runs once the children it needs are built (milestones done, checks passed, PRs raised). A check you chose to go on with while it fails doesn't hold it back, and neither does a PR you said not to raise.
- It raises a PR for every child unless you say not to. It still pushes the branch of a child that gets no PR.
- A fix to code from a lower child is committed on that child's branch, then merged up the stack. Graft pushes the branches this changes once their checks pass, which adds commits to their open PRs.
- A Progress table in `roadmap.md`, and in the parent issue when the roadmap is published, shows each child's state.

Once every child is built:

1. Graft offers to run the end-to-end checks on the top of each repo's stack, and its report lists the merge order.
2. Merge the PRs bottom up, each with a merge commit, deleting its branch so GitHub retargets the next PR.
3. Run `/graft:orchestrate <roadmap>` again. It closes each merged child's issue. If an open PR still targets a merged child's branch, Graft changes its base.
4. Once every child has merged, it runs the end-to-end checks on each repo's base. When they pass, it closes the roadmap's issue and the issues the roadmap resolves.

### /graft:execute

```text
/graft:execute [plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable] [pr request]
```

Plans and builds in one session, then raises pull requests as `/graft:orchestrate` does.

```text
/graft:execute add a dark mode toggle to the settings page
```

You answer the planning questions. Graft reviews the plan and starts building in the same conversation. Unlike `/graft:plan`, it doesn't ask first whether to review the plan. If planning didn't raise a question for you, Graft asks whether to go ahead before it builds. Name a finished plan and it goes straight to the build.

- **When to use it.** Use it for work small enough that the plan and the build fit in one conversation. There is no `/clear` in between. For bigger work, or to read the plan before any code changes, [plan first](./workflows.md#i-want-to-read-the-plan-first), then run `/graft:orchestrate`.
- **Pull requests.** Graft pushes the branch and raises or updates the PR by the same [pull request rules](#pull-requests) as `/graft:orchestrate`, including for a repo with no GitHub remote. Add a PR request, such as `raise a ready PR`, to guide it, or [`no PR`](./customise.md#change-when-graft-opens-a-pr) to skip it.
- **Checks.** The same [rules for checks](#checks) apply. Graft asks for permission during planning when a check would affect something outside the repo.

### /graft:yolo

```text
/graft:yolo [plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable] [pr guidance]
```

Runs `/graft:execute` and makes the calls you would usually make, ending in a pull request that's ready for review.

```text
/graft:yolo add a dark mode toggle to the settings page
```

Graft makes the planning decisions and records them in the plan. It asks only when the request is unclear. The plan's `## Decisions` lists each decision it makes without asking, those made during the build included.

**Your uncommitted changes.** Before it starts, Graft sorts them:

- Changes related to the work are committed on its branch.
- Unrelated changes are stashed. Once the run's PR work has settled, whether or not it raised a PR, Graft puts the stash back if it applies cleanly. Otherwise its closing summary names the stash it left.
- Files that look like secrets, such as `.env`, are never committed. Untracked ones stay where they are, and changes to tracked ones are stashed.

**Pull requests.** Graft pushes the branch and raises or updates the PR by the same [pull request rules](#pull-requests) as `/graft:orchestrate`, including for a repo with no GitHub remote, with these differences:

- A PR is ready for review unless the arguments name a state. That includes a draft the branch already has open.
- Graft decides for itself whether to update an open PR or only push to it.

Graft doesn't merge the PR. The PR has screenshots when Graft can capture them.

**Checks.** It never asks to run a check that affects something outside the repo. Without your permission, or once that is used, it lists the check in its report.

**When it can't go on.** Graft stops for something it can't get past, such as missing credentials or a failure a fix doesn't clear. It doesn't raise a PR for the unfinished work. If the stop leaves uncommitted changes, Graft leaves your stash alone and names it in the report.

**Roadmaps.** Given a roadmap, it runs each runnable child in turn without asking how to move between them. It runs only the automated end-to-end checks, and leaves the roadmap's parent issue and the issues it resolves open, and its folder in place.

## Review and ship

### /graft:diff

```text
/graft:diff [mode: batch (default) | auto]
```

Publishes the current branch's changes against the default branch, uncommitted ones included, as a private claude.ai artifact you can comment on line by line. It needs the claude.ai Artifact tools in Claude Code. Send each comment to Claude from the page; plain comments do not reach the session. In `batch` mode, Claude replies in each thread and changes code only when you reply with a go-ahead or press Finish review. In `auto` mode, it applies each comment as it arrives. [`diff.comments`](./settings.md#diffcomments) sets the default mode.

### /graft:pr

```text
/graft:pr [guidance] [state: draft (default) | ready-state (pr.state: ready)]
```

Pushes the branch and opens a pull request, or updates the one the branch already has open.

```text
/graft:pr raise a ready PR
```

You usually don't need this command, because `/graft:orchestrate`, `/graft:execute` and `/graft:yolo` raise the pull request themselves. Use it after a run with `no PR`, or for a branch you built without Graft.

Before you run it, commit your changes and switch to the branch you want to raise. It stops if the working tree has uncommitted changes, or if you're on the default branch. It needs a GitHub repo, so it can't raise a PR for a repo with no GitHub remote.

**A new PR:**

- It targets the base saved on the branch (as `/graft:orchestrate` saves a plan's recorded base), else the default branch.
- It opens in the state the arguments name, else in the state [`pr.state`](./settings.md#prstate) sets (draft by default).

**An existing PR.** When the branch already has an open PR, Graft pushes your commits and rewrites its title and body instead. It keeps the PR's base, and changes its state only when the arguments name one.

**The description.** Graft follows the repo's PR template when it has one. Anything else you write in the arguments is guidance for the description.

**Screenshots:**

- On a new PR, it attaches screenshots of the finished branch when the work changes a UI it can capture. On a branch that already has an open PR, it attaches them only when you ask.
- It never takes before shots, because the work is already done. A PR from `/graft:orchestrate`, `/graft:execute` or `/graft:yolo` can show before and after side by side.
- Screenshots go under a Screenshots heading, grouped under sub-headings that say what they show.

### /graft:review

```text
/graft:review [pr number | url] [reviewer model: sonnet | opus (default) | fable]
```

Gets two reviews of a change, one from a reviewer looking for bugs and one from an adversarial reviewer looking for reasons it should not ship, and combines them into one list with a severity for each finding. Reviewing a PR needs a clone of the PR's repo. With no PR named, it offers the current branch's PR if there is one; otherwise it reviews the current branch against the default branch, plus uncommitted and untracked changes. Afterwards you can post the findings you pick to the PR as comments, or have `/graft:execute` fix them.

## Change and update your copy

### /graft:update

```text
/graft:update [<version>] [mode: ask (default) | auto]
```

Merges the latest Graft into your clone, keeping your mods, and offers you a new version when there is one.

```text
/graft:update
```

It takes updates from upstream: `pleb/graft`, or your organisation's [interstock](../README.md#interstocks), its shared copy of Graft. A mod is a change you made to your clone with `/graft:modify`. It needs Claude Code 2.1.273 or later.

Update works on `~/.my-graft`, unless you run it in another clone of Graft, such as your team's. It tells you which one before it changes anything.

If an update, an upgrade or a mod doesn't go as you expect, see [Troubleshooting](./troubleshooting.md).

#### Your own copy

- In `ask` mode it lists what is new and asks before merging. In `auto` mode it merges without asking. [`update.mode`](./settings.md#updatemode) sets the default.
- When a conflict touches a mod, Graft resolves it so the mod's recorded intent still holds. It asks when it can't, in `auto` mode too.
- When you have mods, a reviewer and an adversarial reviewer check the merge before it is committed.
- The merge is pushed to your `my-graft` repo, without a PR.

Then load the update:

```text
/reload-plugins
```

#### A team copy

Run it in your clone of the interstock and Graft raises the merge as a PR instead of pushing it to the version's branch. Merge that PR with a merge commit. Colleagues can get the update after that.

Upgrade your own copy first when the team copy is already on a later version than yours. [Maintain the team copy](./interstocks.md#maintain-the-team-copy) has the steps for moving a team copy to a new version, and for testing one on `next`.

#### The stock repo

In a clone of `pleb/graft`, a merge is raised as a PR too. The versions there are the repo's own branches, so Graft doesn't offer an upgrade. Name a version and it gives you the git command that switches to it.

#### New versions

Graft comes in versions, each on its own branch: `v1`, `v2` and so on, and `next`, which holds the version being prepared. Your clone gets its updates from the version its branch is named after. A change that removes something or alters a default waits for a new version.

When a newer version is out and your copy has the latest of its own, update shows what the new one changes and asks before it upgrades you, even in `auto` mode. Staying where you are doesn't change anything. On `next`, [the offer comes first](#following-next).

An upgrade moves your copy to a new branch, pushes it and makes it the default branch of your `my-graft` repo. It leaves your old branch in place so you can go back.

From `main`, the line before `v1`, the upgrade starts from a clean copy of the new version:

- Your settings come with you.
- Graft lists your mods and you pick which to bring. It rebuilds each one to fit the new version. The ones you leave behind stay on `main`.
- Graft asks which old behaviours to keep, and whether to back up or delete finished plans.

To move to a version yourself, name it, as in `/graft:update <version>`. Graft upgrades one version at a time. If the one you name is further ahead, it offers the first step, then tells you to run the command again. Naming a lower number doesn't move you back; see [Going back](#going-back).

#### Following `next`

To follow the version being prepared:

```text
/graft:update next
```

Until `v1` is out, `next` is its beta. It can break at any time, and it changes often. Tell us what goes wrong in [an issue](https://github.com/pleb/graft/issues).

Graft shows what comes in and asks before it moves you. For your own copy, it also makes `next` the default branch of your `my-graft` repo.

To join from `main`, run plain `/graft:update` first, then `/reload-plugins`, because older copies of `main` don't accept the name `next`. Graft doesn't offer `next`, so you have to name it. The move starts from a clean copy, like any [upgrade from `main`](#new-versions). If your copy gets its updates from a team copy, [the team copy has to move first](./interstocks.md#test-the-next-version). Once `next` is past `v1`, upgrade to a numbered version before you join.

When a version is out that contains the work from `next` your copy has, `/graft:update` offers it before it brings in `next`'s updates, even in `auto` mode:

- **Move to** the version, and your mods come with you. Graft makes the version the default branch of the repo, a team repo included.
- **Stay on next**, and the update carries on. It can take your copy past the version, and then Graft can't move you to it.

You can also name the version, as in `/graft:update v1`.

If you joined from `main`, the move also offers you what has changed on your copy's `main` since. In your own copy, the changes you pick go in as part of the move. In a team copy, your choices go into `next` as a PR, even if you don't pick any. Merge it with a merge commit, then run `/graft:update` again.

When you move a team copy to or from `next` and the team repo doesn't have the new branch, Graft pushes it there without a PR once you agree, and colleagues can get it straight away.

#### Going back

After an upgrade, ask Claude to undo it. [Go back after an upgrade](./troubleshooting.md#go-back-after-an-upgrade) has the prompt and what happens to your mods and settings.

How you leave `next` depends on where you joined it:

- **From `main`,** ask Claude to undo the upgrade, as above.
- **From a numbered version,** run `/graft:update` with that version. When it is older than your copy, Graft doesn't switch for you. It gives you the commands to go back, if your clone still has the old branch.

#### If an upgrade stops part-way

Run `/graft:update` again, and don't clean up the clone yourself. [An upgrade stopped part-way](./troubleshooting.md#an-upgrade-stopped-part-way) says what to expect. Until the upgrade is finished, `/graft:modify` stops and tells you to run `/graft:update`, unless all that's left is a last step waiting on someone, such as a repo admin.

### /graft:modify

```text
/graft:modify [when... do...]
```

Changes your copy of Graft, one mod at a time. Each mod is recorded with its intent in `MODS.md` so `/graft:update` can keep it. Describe the behaviour you want. Graft settles the change with you, implements it, has a reviewer and an adversarial reviewer check it, then commits it and pushes it to your `my-graft` repo. Run it in a clone of an interstock or of `pleb/graft` and it raises a PR instead. Like update, it needs Claude Code 2.1.273 or later.

```text
/graft:modify after raising a pr, monitor the ci checks and fix anything that fails
```

[Customise Graft](./customise.md) has prompts for common changes.

### /graft:tune

```text
/graft:tune [guidance] [window: 14 days (default) | <n> days]
```

Reads your `/graft:plan`, `/graft:roadmap`, `/graft:orchestrate`, `/graft:execute` and `/graft:yolo` runs from the last 14 days (or the window you give) for corrections you keep making to how Graft works. A correction counts only when it shows up in at least two tasks across at least two sessions. You pick which findings to keep, and each one becomes a mod through `/graft:modify`.

## Settings and removal

### /graft-settings

```text
/graft-settings
```

Opens a pane in Claude Code that edits Graft's defaults and per-repo overrides in `~/.my-graft/graft-settings.json`. Each change is committed and pushed to your `my-graft` repo. Where the pane cannot open, the command prints the current settings instead. [Graft settings](./settings.md) lists every setting and how the settings files combine.

### /graft:uninstall

```text
/graft:uninstall
```

Removes Graft from Claude Code and deletes `~/.my-graft`, after asking first. Before it asks, it shows the output of `git status --short --branch` for the clone (its branch, uncommitted changes and untracked files) and lists any files under `.claude/graft/` or `.claude/plans/` that deleting the clone would delete. It does not list stashes, other branches or ignored files. Your `my-graft` repo on GitHub stays, so installing again later brings your mods back.
