# Graft commands

[Choose a workflow](./workflows.md) · [Shared arguments](#shared-arguments) · [Checks](#checks) · [Pull requests](#pull-requests) · [Stacked PRs](#roadmaps)

| What you want to do             | Command                                   | What you get by default                                  |
| ------------------------------- | ----------------------------------------- | -------------------------------------------------------- |
| **Plan and build**              |                                           |                                                          |
| Investigate a question          | [`/graft:research`](#graftresearch)       | A report you can use for planning                        |
| Review a plan before building   | [`/graft:plan`](#graftplan)               | A saved plan split into milestones                       |
| Split a project across PRs      | [`/graft:roadmap`](#graftroadmap)         | A roadmap and individually testable child plans          |
| Build a saved plan              | [`/graft:orchestrate`](#graftorchestrate) | Reviewed commits, checks and a draft PR                  |
| Plan and build together         | [`/graft:execute`](#graftexecute)         | You answer planning questions. Graft opens a draft PR.   |
| Leave the decisions to Graft    | [`/graft:yolo`](#graftyolo)               | A record of the decisions and a PR ready for review      |
| **Review and ship**             |                                           |                                                          |
| Comment line by line            | [`/graft:diff`](#graftdiff)               | A private page where you can discuss changes with Claude |
| Open or update a PR             | [`/graft:pr`](#graftpr)                   | A new draft or a rewritten title and description         |
| Get a second opinion            | [`/graft:review`](#graftreview)           | Findings from two reviewers, with severity ratings       |
| **Change and update your copy** |                                           |                                                          |
| Bring in updates                | [`/graft:update`](#graftupdate)           | A summary to review before merging                       |
| Teach Graft a rule              | [`/graft:modify`](#graftmodify)           | A change that Graft keeps across updates                 |
| Find rules in past corrections  | [`/graft:tune`](#grafttune)               | Suggestions from the last 14 days                        |
| **Settings and removal**        |                                           |                                                          |
| Change a default                | [`/graft-settings`](#graft-settings)      | A settings pane with per-repo overrides                  |
| Remove Graft                    | [`/graft:uninstall`](#graftuninstall)     | A chance to check local files before deletion            |

## Shared arguments

Type the command followed by your request in Claude Code. For example, to plan a change for issue #42 and use Sonnet for reviews, run this in the issue's repo.

```text
/graft:plan Export only orders that match the current filters. #42 sonnet
```

In the signatures below, brackets mark optional arguments, `|` separates choices and `(default)` shows the built-in default. Leave those symbols out of your request. Where a command accepts issues or a reviewer model, put them anywhere in the request.

- **Issues.** Use `#42`, `owner/repo#42` or a GitHub issue URL. Graft reads each issue. Choose **Resolves** to close it when the PR merges or **Related** to link it only. The PR includes a `Resolves` line for each open issue it closes.
- **Reviewer model.** Choose `sonnet`, `opus` or `fable` for the reviewer agents. Otherwise Graft uses [`common.reviewerModel`](./settings.md#commonreviewermodel), initially `opus`.

## Plan and build

### /graft:research

```text
/graft:research [research path | research name | question] [issues] [reviewer model: sonnet | opus (default) | fable]
```

```text
/graft:research Why do large order exports time out? Compare the time spent
querying orders with the time spent writing the CSV. Use generated data.
```

Researchers read the code and other sources. Experimenters run code in temporary Git worktrees. An adversarial reviewer challenges the findings. Your project code stays unchanged.

Graft writes the report as it goes to `.claude/graft/research/<name>/report.md`. Give the report name to `/graft:research` to continue, or to `/graft:plan`, `/graft:roadmap`, `/graft:execute` or `/graft:yolo` to use the findings.

### /graft:plan

```text
/graft:plan [plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable]
```

```text
/graft:plan Move order exports to a background job. Make retries safe
if the browser loses the response after the job starts.
```

Start with a sentence, a spec or a research report. Graft reads the relevant code and asks questions in rounds. It saves the agreed approach in `.claude/graft/plans/<name>.md`, split into milestones you can build and check individually. The first time, Graft asks whether Git should ignore the folder.

Describe any screenshots you want in the PR. The plan records those instructions and any [permission you give for external checks](#checks).

For a plan saved as `background-exports.md`, ask for a revision like this.

```text
/graft:plan background-exports Add a test for two retries arriving together.
```

When you're ready to build, run `/clear`, then [`/graft:orchestrate background-exports`](#graftorchestrate).

### /graft:roadmap

```text
/graft:roadmap [roadmap name | plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable] [publish: local (default) | github]
```

```text
/graft:roadmap Redesign the customer portal. Split the layout, account roles
and invoice page into separate PRs. Restrict invoices to billing admins.
```

Graft plans with you and leaves the code unchanged. Ask it to research first to run [`/graft:research`](#graftresearch) before planning. For [work across repos](./workspaces.md), start in their parent folder and set [`plan.outsideRepoPlans`](./settings.md#planoutsiderepoplans) to `here`.

In `.claude/graft/plans/<name>/`, you'll find two kinds of files.

- **`roadmap.md`** lists the build order, shared contracts and end-to-end checks for the merged result.
- **Child plans** describe changes you can test and merge individually. Children touching the same repo build on each other as [stacked PRs](#roadmaps).

To revise the whole roadmap, give its name. To revise one child, use `<roadmap>/<child>`. If a fix affects work already built, Graft adds milestones to the child that owns that code. New features and changes to merged work get a new child.

**Publish to GitHub** by adding `github` or setting [`roadmap.publish`](./settings.md#roadmappublish) to `github`. You'll need `gh` 2.94.0 or later.

```text
/graft:roadmap portal-redesign #42 github
```

Graft appends the roadmap to the first issue you name, preserving its text, or creates a parent issue if you omit the number. Each child gets a sub-issue with dependencies marked **blocked by**. Once linked, the roadmap publishes revisions by default. Add `local` to keep a revision on your machine.

Edit the plan files. Publishing again replaces the roadmap section and child issue descriptions from those files.

### /graft:orchestrate

```text
/graft:orchestrate [plan path | plan name | task] [issues] [reviewer model: sonnet | opus (default) | fable]
```

After planning, run `/clear` to start with fresh context. Give Graft a plan name, a [roadmap](#roadmaps) or a list of tasks.

```text
/graft:orchestrate background-exports
```

Graft builds and reviews the changes, runs checks and opens a draft PR by default. To review the commits locally first, add `no PR`.

```text
/graft:orchestrate background-exports no PR
```

To open a PR ready for review and close an issue when it merges, say so in the request.

```text
/graft:orchestrate background-exports Raise a ready PR that resolves #42.
```

[Branches and commits](#branches-and-commits) · [Reviews](#reviews) · [Checks](#checks) · [Pull requests](#pull-requests) · [Roadmaps](#roadmaps)

#### Branches and commits

On the default branch or the base named in your plan, Graft creates a feature branch. On another branch, it stays there. If that branch lacks commits from the planned base, Graft asks how to proceed.

Graft starts new branches from the planned base when given and saves it for [`/graft:pr`](#graftpr). A worker implements each milestone. Graft commits it before review and commits review fixes separately.

#### Reviews

A reviewer checks each substantial batch of changes. Before building on a risky change, Graft brings in an adversarial reviewer too. This includes changes to contracts, schemas, stored data, security and code called from outside the plan.

After the milestones, editors tidy comments and documentation. A final review covers any remaining commits, including those edits. By the end, both reviewers have covered the milestone changes. Graft checks the final fixes itself.

#### Checks

Graft runs the repo's tests and other checks after review. An agent tries the plan's hands-on checks and lists anything left for you in the report. You can [reserve specific checks for yourself](./customise.md#leave-some-manual-checks-to-me).

**Permission for external checks covers one attempt.** For actions such as deploying, sending a message or writing to a shared database, name the action and target during planning or in the command.

```text
/graft:orchestrate background-exports You may send one test export email
to the staging mail catcher. Leave production checks to me.
```

Graft records attempts in `.claude/graft/external-checks.md`. Without permission, it leaves the check for you. A failed attempt appears in the report and PR. Before retrying, Graft needs fresh permission. [Check the external system first](./troubleshooting.md#a-run-was-interrupted).

#### Pull requests

| Situation                        | What Graft does                                                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No open PR                       | Pushes the branch and opens a draft unless you request a ready PR or change [`pr.state`](./settings.md#prstate).                                                                |
| Open PR                          | Pushes commits. It asks if it's unclear whether to rewrite the title and body. It keeps the state unless you specify one and asks before switching to a different planned base. |
| You or the plan specify `no PR`  | Keeps commits local and leaves any open PR alone unless you request a push. **Roadmap branches still get pushed.**                                                              |
| No GitHub remote                 | Skips the push and PR for that repo and explains why in the report.                                                                                                             |
| [Several repos](./workspaces.md) | Opens a PR in each changed GitHub repo and links them together.                                                                                                                 |

Include instructions for the PR description in your request. For UI changes Graft can capture, the PR shows the same screen before and after, side by side.

#### Roadmaps

```text
/graft:orchestrate portal-redesign
```

Keep the [roadmap](#graftroadmap) folder outside a repo or ignored by Git. Each repo needs a GitHub remote. Graft reports missing remotes, and a child that changes only a repo without one can't finish.

Choose whether to pause after each child, continue automatically or let Graft decide where to stop. To build or resume just one child, name it directly.

```text
/graft:orchestrate portal-redesign/account-roles
```

Follow the **Progress** table in `roadmap.md` or the published parent issue. See the [customer portal walkthrough](./workflows.md#i-need-several-pull-requests) for an example.

- **Dependencies.** A child can start when its dependencies have finished their milestones, passed checks and opened PRs. You can accept a failing check or skip a PR. **Graft still pushes the branch with `no PR`.**
- **Branches.** Each `<roadmap>/<child>` branch starts from the previous unmerged child in the same repo. You can review one PR while Graft builds the next.
- **Fixes.** Graft fixes earlier work on the branch that owns it, merges the fix up the stack and pushes the affected branches after checks pass.

**After all children are built**

1. Graft offers to run the end-to-end checks on the top of each repo's stack, and its report lists the merge order.
2. Merge the PRs bottom up, each with a merge commit, deleting its branch so GitHub retargets the next PR.
3. Run `/graft:orchestrate <roadmap>` again. It closes each merged child's issue. If an open PR still targets a merged child's branch, Graft changes its base.
4. Once every child has merged, it runs the end-to-end checks on each repo's base. When they pass, it closes the roadmap's issue and the issues the roadmap resolves.

### /graft:execute

```text
/graft:execute [plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable] [pr request]
```

```text
/graft:execute Export all orders that match the filters across every page.
Keep the CSV columns unchanged. Add a test with two pages of results.
```

Answer the planning questions. Graft automatically reviews the plan and starts building in the same conversation. If planning raised no questions, it asks before building. Give it a finished plan to go straight to the build.

The same [checks](#checks) and [PR options](#pull-requests) apply as for `/graft:orchestrate`. Graft asks about external checks during planning. Add `no PR` to keep a single plan's commits local or `raise a ready PR` to skip the draft.

For larger changes or a pause before coding, [plan and build in separate conversations](./workflows.md#i-want-to-read-the-plan-first).

### /graft:yolo

```text
/graft:yolo [plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable] [pr guidance]
```

```text
/graft:yolo Test order exports with commas, quotes and line breaks in names.
Read the CSV back and check each name. Only edit tests.
```

Graft asks only when the request is unclear. It records its planning and build choices in the plan's **Decisions** section.

**Check your working tree first.** Graft commits related changes on its branch and stashes unrelated changes. It skips files that look like secrets, such as `.env`, stashing tracked changes and leaving untracked files in place.

After the run, even with `no PR`, Graft restores the stash if it applies cleanly. If it can't, or a stopped run leaves uncommitted work, the report names the stash.

- **Pull requests.** The usual [PR options](#pull-requests) apply, but Graft marks even an existing draft **ready for review** unless you specify a state. It decides whether to rewrite an open PR or just push commits. You merge it.
- **External checks.** Graft never pauses to ask for [permission](#checks). If you haven't granted it or Graft has used it, the report leaves the check for you.
- **Blocked work.** If credentials are missing or a fix fails to clear a blocker, Graft stops without opening a PR for unfinished work.
- **Roadmaps.** Graft builds each available child in turn without asking where to pause. It runs only automated end-to-end checks, keeps the roadmap folder and leaves the parent issue and any issues the roadmap resolves open.

## Review and ship

### /graft:diff

```text
/graft:diff [mode: batch (default) | auto]
```

Run `/graft:diff` to compare your branch with the default branch, including uncommitted changes. You'll need the claude.ai Artifact tools in Claude Code.

1. Open the private claude.ai artifact and comment on a line.
2. **Send the comment to Claude** from the page. Plain comments stay on the page.
3. In `batch` mode, read Claude's reply in the thread. Give the go-ahead there or press **Finish review** to apply changes.

To apply each comment as you send it, use `auto`. Change the default with [`diff.comments`](./settings.md#diffcomments).

```text
/graft:diff auto
```

### /graft:pr

```text
/graft:pr [guidance] [state: draft (default) | ready-state (pr.state: ready)]
```

```text
/graft:pr Mark it ready. Explain how to test the export with two pages of orders.
```

Use this after `no PR` or for work you built yourself. Switch to the feature branch and commit your changes first. Graft stops on the default branch, with uncommitted changes or without a GitHub remote.

Graft pushes your commits and follows the repo's PR template when available.

|                       | New PR                                                                         | Open PR                 |
| --------------------- | ------------------------------------------------------------------------------ | ----------------------- |
| Title and description | Writes both using your guidance                                                | Rewrites both           |
| Base                  | Saved branch base or the default branch                                        | Keeps the current base  |
| State                 | Draft unless you specify a state or change [`pr.state`](./settings.md#prstate) | Changes only on request |
| Screenshots           | Captures the finished UI when possible                                         | Adds them on request    |

For before and after screenshots, [ask during the build](#pull-requests). By the time you run `/graft:pr`, only the finished screen is available.

### /graft:review

```text
/graft:review [pr number | url] [reviewer model: sonnet | opus (default) | fable]
```

```text
/graft:review 123 sonnet
```

To review a PR, run the command in a clone of its repo with the PR number or URL.

Run `/graft:review` without arguments to review your branch. Graft offers its open PR if there is one. Otherwise it compares the branch with the default branch, including uncommitted and untracked changes.

One reviewer looks for bugs. An adversarial reviewer looks for reasons to hold the release. Graft combines their findings and rates each by severity. Pick which findings to post as PR comments or ask [`/graft:execute`](#graftexecute) to fix them.

## Change and update your copy

### /graft:update

```text
/graft:update [<version>] [mode: ask (default) | auto]
```

```text
/graft:update
```

Review the changes, approve the merge and run `/reload-plugins` to load the update. Graft usually updates `~/.my-graft`, the local copy of your private `my-graft` repo. If you run the command inside another Graft clone, it updates that clone. Check the location Graft shows before it starts. Updates and modifications require Claude Code 2.1.273 or later.

[New versions](#new-versions) · [Following `next`](#following-next) · [Going back](#going-back) · [Interrupted upgrades](#if-an-upgrade-stops-part-way)

#### Your own copy

Updates come from `pleb/graft` or your [team's shared copy](./interstocks.md). Graft pushes the merge directly to your private repo.

- **Merge automatically** with `/graft:update auto` or change [`update.mode`](./settings.md#updatemode).
- **Keep your changes.** For each custom change (mod), Graft uses the intent recorded in `MODS.md` to resolve conflicts. It asks for help if needed, even in `auto` mode. When you have mods, two reviewers check the merge before Graft commits it.

#### A team copy

If your team already follows a newer version, upgrade your own copy first. Run `/graft:update` inside the team clone to open a PR. Use a merge commit so colleagues can [pick up the update](./interstocks.md#bring-in-updates).

#### The stock repo

In `pleb/graft` itself, Graft opens a PR for a merge. Versions are branches in this repo. Name a version to get the Git command to switch branches. Graft doesn't offer upgrades here.

#### New versions

Your branch determines which updates you get. Graft saves removals and changes to defaults for a new numbered version (`v1`, `v2` and so on). [`next`](#following-next) tracks work in progress.

Once your version is up to date, Graft explains what changes in the next release and asks before upgrading, even in `auto` mode. You can stay on your branch. On `next`, the offer comes **before** updates.

An upgrade pushes a new branch and makes it the default on your private repo. Graft keeps the old branch so you can [go back](#going-back).

Use `/graft:update <version>` to request a version. Graft moves forward one release at a time. Repeat the command for each step. Naming an older release won't switch you back.

<details>
<summary>Upgrading from main</summary>

Graft starts with a clean copy of the new version and brings your settings across. Pick the mods to rebuild. The others stay on `main`. Graft asks which old behaviours to keep and whether to back up or delete finished plans.

</details>

#### Following `next`

```text
/graft:update next
```

Request `next` explicitly to try the upcoming version. Until `v1` ships, this is its beta. Expect frequent changes and possible breakage. [Report problems on GitHub](https://github.com/pleb/graft/issues).

Graft shows the changes and asks before switching. It makes `next` the default branch of your private repo.

**Joining from `main`**

1. If you get updates from a team copy, [move the team first](./interstocks.md#change-versions).
2. Run `/graft:update`, then `/reload-plugins`. Older copies don't recognise `next`.
3. Run `/graft:update next` for a [clean upgrade](#new-versions). Once `next` has passed `v1`, upgrade to a numbered release first.

**When a release catches up with your copy**, Graft offers it before updating `next`, even in `auto` mode.

- **Move to the release** to bring your mods across and make the release the default branch, including for a team repo.
- **Stay on `next`** to continue updating. You may pass the release and lose the option to move to it.

<details>
<summary>Changes left on main and team branches</summary>

If you joined from `main`, choose which later changes on that branch to bring along. Your own copy takes them during the move. For a team copy, Graft opens a PR against `next` even if you select none. Use a merge commit, then run `/graft:update` again.

When moving a team to or from `next`, if the destination branch doesn't exist on the team repo, Graft asks before pushing it directly. Colleagues can use it immediately.

</details>

#### Going back

After an upgrade, including a move from `main` to `next`, [ask Claude to undo it](./troubleshooting.md#go-back-after-an-upgrade).

If you joined `next` from a numbered version, run `/graft:update` with that version. If it's older than your copy and the branch still exists locally, Graft gives you the commands to switch back.

#### If an upgrade stops part-way

Run [`/graft:update` again](./troubleshooting.md#an-upgrade-stopped-part-way). Leave the files in place. Graft pauses `/graft:modify` until the upgrade finishes unless only a final step for someone else remains, such as a repo admin's approval.

### /graft:modify

```text
/graft:modify [when... do...]
```

```text
/graft:modify When a plan changes a database schema, include a rollback
strategy and explain how to verify it.
```

Describe one lasting rule. Review the plan before Graft edits your copy. Two reviewers check the change. Graft records its intent in `MODS.md` for future updates, commits the change and pushes it to your private repo. Run `/reload-plugins` and try the rule on your next task.

In a [team clone](./interstocks.md#change-how-the-teams-graft-works) or `pleb/graft`, Graft opens a PR instead. Requires Claude Code 2.1.273 or later.

See [Customise Graft](./customise.md) for examples and [how to revise or remove a rule](./customise.md#change-your-mind).

### /graft:tune

```text
/graft:tune [guidance] [window: 14 days (default) | <n> days]
```

```text
/graft:tune Look for corrections about testing over the last 30 days.
```

By default, Graft looks back 14 days through your `/graft:plan`, `/graft:roadmap`, `/graft:orchestrate`, `/graft:execute` and `/graft:yolo` runs. A correction must appear in at least two tasks across at least two sessions.

Pick the corrections you want to keep. Graft turns each into a rule through [`/graft:modify`](#graftmodify).

## Settings and removal

### /graft-settings

```text
/graft-settings
```

Change your defaults or override them for one repo or folder in Claude Code. Graft saves each edit in `~/.my-graft/graft-settings.json`. Graft commits and pushes it to your private repo.

If the pane can't open, Graft prints the current settings. See [all settings](./settings.md) and [which value takes precedence](./settings.md#how-settings-combine).

### /graft:uninstall

```text
/graft:uninstall
```

**Before you confirm**, check for local work you want to keep. Graft shows the branch, uncommitted changes and untracked files from `git status --short --branch`. It also lists files under `.claude/graft/` and `.claude/plans/` that deletion would remove. Check stashes, other branches and ignored files yourself.

Confirming removes Graft from Claude Code and deletes `~/.my-graft`. Your private GitHub repo stays in place. Reinstalling restores the mods you've pushed.
