# Upgrade to v1

This upgrades a Graft clone from `main`, the line before versions, to `v1`. Each later version's file replaces this one and covers only the step from the version before it.

You are the agent running `/graft:update`, and the user has said yes to `## What changes`. This file is the whole procedure. Don't apply a rule from the skill that sent you here where the two differ. After compaction, read it again with `git -C <target> show upstream/v1:agent-upgrade.md`.

- `<target>` is the clone `/graft:update` is running on.
- `<origin-repo>` is the `owner/repo` of its `origin`. Compare `owner/repo` case-insensitively, whatever the URL form.
- The clone is an interstock (an organisation's copy of Graft) when `<target>/INTERSTOCK-MODS.md` names `<origin-repo>`; otherwise it is a personal clone. The registry, which records its mods, is `INTERSTOCK-MODS.md` for an interstock and `MODS.md` for a personal clone.
- `<work>` is the branch the upgrade is made on: `v1` for a personal clone, `graft/upgrade-v1` for an interstock (or, when there are several, the one with the highest `-2`, `-3` ending).

Ask every question with `AskUserQuestion`, whatever the mode. If a command fails, help the user resolve it, then carry on. Never rebase, force-push, delete or reset a branch that holds commits, except where a step here says to delete one.

## What changes

**Versions.** Graft now comes in versions, each on its own branch: `v1`, then `v2` and so on. Your copy moves to a new `v1` branch, and `/graft:update` keeps it up to date with Graft's `v1`. A change that removes something or alters a default waits for the next version, and you see what changes before you choose to upgrade.

**Your GitHub repo.** The upgrade pushes `v1` to your Graft repo and makes it the repo's default branch, so a new machine gets `v1`. Your `main` branch stays as it is, on this machine and on GitHub. For a team copy (an interstock), the upgrade is a pull request first, and colleagues are offered `v1` once it's merged and you run `/graft:update` again.

**Pull requests.** `/graft:orchestrate` and `/graft:execute` finish by raising a pull request for each repo they changed. Say `no PR` when you don't want one. They, and `/graft:pr`, attach screenshots when the work changes a UI they can capture.

**Manual checks.** An agent runs the hands-on checks in a plan that it can. Graft doesn't pause for the rest; it lists them for you in its report. A check of any kind that affects something outside your repo, such as sending a message or writing to a shared database, runs only when you allow it, and once each time you do. `/graft:plan` asks when a plan needs one.

**Diff pages.** New `/graft:diff` pages start with the file list as a tree. You can still switch to flat on the page.

**Settings that are gone.**

<!-- oxfmt-ignore -->
| Setting | Its default was | What v1 does |
| --- | --- | --- |
| `pr.mode` | `manual` | Raises pull requests and attaches screenshots, as `auto` did |
| `orchestrate.agentDoesManualChecks` | `false` | Has an agent run the manual checks it can, as `true` did, but one that affects something outside your repo only when you allow it |
| `orchestrate.manualChecks` | `ask` | Lists the checks left for you in the report, as `defer` did |
| `plan.manualChecksQuestion` | `orchestrate` | Nothing, because the question it moved is gone |
| `diff.fileList` | `flat` | Starts with the tree, as `tree` did |

For each one that would change how Graft works for you, you're asked whether to keep the old behaviour as a mod.

**Your mods.** They come with you. You're asked when a mod and v1 can't both hold.

**Going back.** You can return to `main` at any time. `v1` stays where it is, so you can upgrade again later.

## Before you start

When `origin` and `upstream` are the same repo, stop: that repo's versions are its own branches, and `git -C <target> switch --no-guess v1 || git -C <target> switch --track origin/v1` moves the clone to one.

### Look for an interrupted upgrade

`graft.pending`, in the clone's own git config, says what is unfinished.

```bash
git -C <target> config --local --get graft.pending
git -C <target> branch --show-current
git -C <target> status --short --untracked-files=all
git -C <target> rev-parse --verify --quiet MERGE_HEAD
```

When the first prints nothing or `waiting main v1`, go to `### Check main`. When it prints anything else but `upgrade main v1`, stop and tell the user to run `/graft:update`, which finishes that first.

With changed files on a branch other than `<work>` or a `graft/main-into-*` one, stop and ask the user to commit or stash them. With changed files or a merge in progress on one of those, list every changed file and ask:

- **Continue**, offered when the last command prints a commit: finish that merge from `### Resolve` to `### Commit`, with `git -C <target> rev-parse HEAD` as `<before>`. When `refs/heads/main` holds the commit it printed, `### Newer commits on main` says what differs. This answers the **Continue** question below too.
- **Discard these files**: run the first block of `### Stop`.
- **Leave them**: stop here, changing nothing, and say how to carry on, as `### Stop` does.

Then go to `main`.

```bash
git -C <target> switch --no-guess main || git -C <target> switch --track origin/main
```

### Check main

```bash
git -C <target> fetch --prune origin
git -C <target> fetch --prune upstream
git -C <target> status --short --branch
```

The last command prints only `## main...origin/main`. If it prints more, work with the user until `main` is clean and level with `origin/main`: pull with `git -C <target> pull --ff-only origin refs/heads/main`, push a personal clone's own commits with `git -C <target> push origin refs/heads/main`, and raise an interstock's as a PR.

`main` also holds everything on `upstream/main`. Skip this check when `upstream` has no `main`.

```bash
git -C <target> merge-base --is-ancestor refs/remotes/upstream/main refs/heads/main
```

When it exits 1, clear `graft.pending` if it is set, with the last command in `### Stop`, then stop and tell the user to run `/graft:update` first or, for an interstock whose update PR is open, to merge that PR first.

For an interstock, also:

- Point `gh` at `origin`: run `(cd <target> && gh repo set-default <origin-repo>)`, asking first when `(cd <target> && gh repo set-default --view)` names another repo. When `printenv GH_REPO` names another repo, prefix every `gh` command with `env -u GH_REPO`.
- Check that merge commits are allowed with `gh repo view <origin-repo> --json mergeCommitAllowed`. When it is `false`, ask the user to enable them, then check again; stop if they decline.

### Pick up earlier work

Mark the upgrade as unfinished. From here, each stop follows `### Stop`.

```bash
git -C <target> config --local graft.pending "upgrade main v1"
```

Take the first that applies. With none, go to `## Upgrade`.

**`origin` has `v1`.** Another machine upgraded, or the user went back.

```bash
git -C <target> show refs/remotes/origin/v1:agent-upgrade.md | head -n 1
```

When that isn't `# Upgrade to v1`, the branch isn't Graft's: stop, and ask the user to rename it on `origin`. Otherwise, follow `### Switch to v1`, then `### Newer commits on main`. For a personal clone, follow `## Settings`, then push. Then follow `### Make v1 the default` and go to `## Report`.

```bash
git -C <target> push origin refs/heads/v1
```

**An interstock's `origin` has `v1-staging`.** List the PRs into it.

```bash
gh pr list -R <origin-repo> --base v1-staging --state all --limit 100 --json number,url,state,headRefName,headRefOid
```

- One is open: name it, say it needs merging with a merge commit, and stop.
- `git -C <target> merge-base --is-ancestor <headRefOid> refs/remotes/origin/v1-staging` succeeds for a merged PR from `<work>`: go to `### Finish an interstock`.
- Otherwise, including after a squash or rebase merge, the upgrade still needs its PR. When neither this clone nor `origin` has `<work>`, restore it from its newest PR with `git -C <target> fetch origin refs/pull/<number>/head:refs/heads/<work>`; with no such PR, go to `## Upgrade`. When only `origin` has it, run `git -C <target> branch --track <work> origin/<work>`. Then continue from it as below, without asking.

**This clone has `<work>`.** It was never published. List what it holds.

```bash
git -C <target> log --oneline refs/heads/main..refs/heads/<work>
```

When it prints commits, say what they are and ask:

- **Continue**: switch to `<work>`, follow `### Newer commits on main`, then go through `### Merge` to `## Publish`. When the merge says `Already up to date`, go to `## Settings`.
- **Start again**: keep the old work under another name with `git -C <target> branch -m <work> <work>-old`, adding `-2`, `-3` and so on while the name is taken, then go to `## Upgrade`.

When it prints nothing, switch to `<work>`, run `git -C <target> merge --ff-only refs/heads/main`, then go to `### Merge`.

### Newer commits on main

`<base>` is the branch that lacks them: `v1`, `v1-staging` or `<work>`. List the commits.

```bash
git -C <target> log --oneline <base>..refs/heads/main
```

For `v1-staging`, name it `refs/remotes/origin/v1-staging`. When it prints nothing, skip this section.

For an interstock whose `<base>` is `v1` or `v1-staging`, the commits go in by PR. When one from a `graft/main-into-<base>` branch is open, name it and stop.

```bash
gh pr list -R <origin-repo> --base <base> --state open --json url,headRefName
```

Otherwise, switch to one this clone has and `origin` doesn't, or create it, adding `-2`, `-3` and so on while the name is taken here or on `origin`.

```bash
git -C <target> switch --no-track -c graft/main-into-<base> refs/remotes/origin/<base>
```

Merge `main`, with the commit before it as `<before>`.

```bash
git -C <target> rev-parse HEAD
git -C <target> merge --no-ff --no-commit refs/heads/main
```

Unless it says `Already up to date`, go through `### Resolve` to `### Commit`, with these differences:

- List `main`'s mods with `git -C <target> log --no-merges --format=%s <before>..refs/heads/main -- <file>`.
- In `graft-settings.json`, keep the settings from both sides.
- Check for lost settings with `refs/heads/main` as `<before>`.
- The review's target is `git -C <target> diff --cached <before>`.

Then, merged now or before, follow `## Settings`, unless `<base>` is `<work>`, whose `## Settings` comes later.

On a PR branch, then follow `### Raise a PR` into `<base>`, and stop.

### Switch to v1

When `git -C <target> rev-parse --verify --quiet refs/heads/v1` succeeds, this clone has a `v1` of its own. Check it for commits `origin` lacks.

- Personal clone: when this prints any, show them and ask **Publish them** or **Keep them apart**.
  ```bash
  git -C <target> log --oneline refs/heads/v1 --not refs/remotes/origin/v1 refs/heads/main refs/remotes/upstream/v1
  ```
- Interstock: when this exits 1, keep them apart, and tell the user.
  ```bash
  git -C <target> merge-base --is-ancestor refs/heads/v1 refs/remotes/origin/v1
  ```

To keep them apart, rename the branch with `git -C <target> branch -m v1 v1-old`, adding `-2`, `-3` and so on while the name is taken. Then switch to `v1` and bring it up to date, merging `origin/v1` when it can't fast-forward.

```bash
git -C <target> switch --no-guess v1 || git -C <target> switch --track origin/v1
git -C <target> pull --ff-only origin refs/heads/v1
```

Go on only when the clone holds what `origin` has. When this fails, stop.

```bash
git -C <target> merge-base --is-ancestor refs/remotes/origin/v1 HEAD
```

## Upgrade

Create `<work>` from `main`. For an interstock, add `-2`, `-3` and so on to `<work>` while `origin` has the name.

```bash
git -C <target> switch --no-track -c <work> refs/heads/main
```

### Merge

Record `<before>`, then merge.

```bash
git -C <target> rev-parse HEAD
git -C <target> merge --no-ff --no-commit upstream/v1
```

For a personal clone, take `site/` from upstream as it is. Run the second command only when `git -C <target> cat-file -e upstream/v1:site` succeeds.

```bash
git -C <target> rm -rfq --ignore-unmatch -- site
git -C <target> restore --source=upstream/v1 --staged --worktree -- site
```

### Resolve

Resolve `<target>/AGENTS.md` first when it is conflicted, then follow its rules for merging. For an interstock, resolve `<target>/interstock.md` next.

For each conflicted file, list the mods that changed it.

```bash
git -C <target> log --no-merges --format=%s upstream/v1..HEAD -- <file>
```

This prints their Change names, and the registry gives their intent. Resolve the file so v1's change lands and each mod's intent still holds. v1 moved some text, so carry a mod to it to where the text is now:

- The clone rules in `skills/common.md` are in `skills/common-clone.md`, its screenshot rules in `skills/common-screenshots.md`, and its settings table in `skills/settings-catalog.md`.
- The roadmap and workspace rules in `skills/orchestrate/SKILL.md` are in `skills/orchestrate/roadmap.md` and `skills/orchestrate/workspace.md`.

For an interstock, step 3 of `interstock.md` also explains the clone's side. Take upstream's side of a hunk it alone explains.

Ask when both can't hold, when no mod explains the clone's side, when v1 now does what a mod did (offer to drop the mod and its row), and when a mod changes something v1 removed. Record each conflict and decision.

Then check that the merge kept every setting a mod added, with v1's own script.

```bash
scripts=$(mktemp -d) &&
  git -C <target> archive upstream/v1 skills | tar -x -C "$scripts" &&
  node "$scripts/skills/catalog-diff.ts" survival <target> <before> upstream/v1
```

It prints a JSON array with each lost setting's `key` and its `row` before the merge. Unless the user chose to drop it, restore the row in `<target>/skills/settings-catalog.md`, in that table's columns.

For an interstock, then make each property in step 3 of `<target>/interstock.md` true, reading `<dir>` as `<target>`, `<owner>/<repo>` as `<origin-repo>`, and `<version>` as `v1`. Keep the public or private form of the install command that `git -C <target> show HEAD:README.md` has under `## Install`. Don't create the registry, commit or push there. Ask before a fix that would undo a mod's intent, and record each fix.

### Review

Stage everything.

```bash
git -C <target> add -A
```

When the registry has at least one mod row, run `graft:reviewer` and `graft:adversarial-reviewer` in parallel, on the `common.reviewerModel` setting, else Opus. The target is `git -C <target> diff --cached upstream/v1`, with `<target>` as an absolute path and the conflicted files named. The intent is the registry rows, the decisions you recorded, that v1's changes land intact and, for an interstock, step 3 of `interstock.md`. Unless `gh variable get GRAFT_SIMULATOR -R <origin-repo>` prints `publish` for an interstock (a publishing interstock), say that `site/`, `npm run test:site` and type errors confined to `site/` are out of scope.

Weigh the findings and send fixes to a `graft:worker`, which leaves them uncommitted. Ask before a fix that changes a mod's behaviour or reverses a decision.

### Validate

```bash
claude plugin validate --strict <target>
```

For a publishing interstock, also check the simulator, and ask whether to fix a failure now or go on.

```bash
(cd <target> && npm ci && npm run test:site)
```

### Commit

After any fix, run the lost settings check again. Then commit.

```bash
git -C <target> add -A
git -C <target> commit --no-edit
```

### Stop

With changed files, list every one with `git -C <target> status --short --untracked-files=all` and ask whether to discard them. On a no, leave the clone as it is, and say that `/graft:update` carries on from there or, when their Graft is too old to know how, that they can ask Claude to follow `git -C <target> show upstream/v1:agent-upgrade.md` from `## Before you start`.

```bash
git -C <target> reset --hard
git -C <target> clean -fd
```

With a clean tree, go back to `main` and clear the mark. `<work>` stays, and the next upgrade picks it up.

```bash
git -C <target> switch --no-guess main || git -C <target> switch --track origin/main
git -C <target> config --local --unset graft.pending
```

## Settings

Find the last commit that settled these settings.

```bash
git -C <target> log -1 --format=%H --grep='^Settle the settings v1 removed$' HEAD --not refs/heads/main refs/remotes/upstream/v1
```

With none, every setting below is unanswered. Otherwise, only a value `<target>/graft-settings.json` has now is, and only when `git -C <target> show <settled>:graft-settings.json` doesn't have the same value in the same place; no such file there means it has none. Ask only about unanswered settings, and skip this section when there are none to ask about.

Find the values in `<target>/graft-settings.json`. `pr.mode` is written `{ "pr": { "mode": "<value>" } }`, at the top level or under a path key that limits it to a repo or folder. A setting with no top-level value has its default.

<!-- oxfmt-ignore -->
| Setting | Default | Ask when it is | The mod that keeps it |
| --- | --- | --- | --- |
| `pr.mode` | `manual` | `manual` | Only `/graft:yolo` and a roadmap's children get PRs without being asked. `/graft:orchestrate` and `/graft:execute` otherwise raise one only when the plan or the user asks. Except in `/graft:yolo` and a roadmap's children, PRs, including one from a direct `/graft:pr`, get screenshots only when the user asks. |
| `orchestrate.agentDoesManualChecks` | `false` | `false` | The agent doesn't run a plan's Manual checks, except in `/graft:yolo`. It runs only Automated checks and lists every Manual check in Report. |
| `orchestrate.manualChecks` | `ask` | `ask` | When a plan has Manual checks left for the user, `/graft:orchestrate` asks at the start whether to pause after each milestone that has them or list them in Report. `/graft:yolo` lists them. |
| | | `pause` | After each milestone with Manual checks left for the user, pause until they report the result. `/graft:yolo` lists those checks in Report. |
| `plan.manualChecksQuestion` | `orchestrate` | `finish` | `/graft:plan` asks that question at the end of planning, in place of `/graft:orchestrate`, and records the answer in the plan. |
| `diff.fileList` | `flat` | `flat` | New `/graft:diff` pages start with the flat file list. |

Ask about each setting once, all in one call, with the options **Keep it as a mod** and **Use v1's behaviour**. Say what the old behaviour is and where it is set: the file and path key, or that it was the default. When a path key's value differs from the top-level one, one question covers both, and the mod names the paths it applies to.

- Skip a setting when a mod in `MODS.md` or `INTERSTOCK-MODS.md` already gives its behaviour.
- Ask about `plan.manualChecksQuestion` in a second call, and only when the user kept `orchestrate.manualChecks` as `ask`. A no to that one is a no to both.

For each one to keep, read `<target>/skills/modify/SKILL.md` and follow its sections `## Implement`, `## Record`, `## Validate` and `## Commit and push`, up to and including its commit, with the table's text as the approved plan and `<work>` as the branch. When a mod fails, clear its changes with `git -C <target> reset --hard` and `git -C <target> clean -fd`, and leave its setting where it is.

After the last mod, edit `<target>/graft-settings.json` once: remove each setting whose mod is committed or for which the user chose v1's behaviour, with each object that leaves empty. Leave a value you didn't ask about, which matches v1 and does nothing there. Then commit the answers, with one line for each setting saying whether it was kept, dropped or left, and why.

```bash
git -C <target> add -A
git -C <target> commit --allow-empty -m "Settle the settings v1 removed" -m "<answers>"
```

In the repo the user is working in, look for these settings in `.claude/graft-settings.json` and `.claude/graft-settings.local.json`. Name each file and setting in Report, and edit them only when the user asks.

## Publish

`git -C <target> status --short` prints nothing. If it prints something, settle it with the user first.

For a personal clone, push `v1`, then follow `### Make v1 the default`.

```bash
git -C <target> push --set-upstream origin refs/heads/v1
```

For an interstock, create `v1-staging` on `origin` from `main` unless `origin` has it, follow `### Raise a PR` into it, then go to `## Report`.

```bash
git -C <target> push origin refs/heads/main:refs/heads/v1-staging
```

### Raise a PR

Save the PR's base on the checked-out branch.

```bash
git -C <target> config branch.<branch>.gh-merge-base <base>
```

Read `<target>/skills/pr/SKILL.md` and follow it, running each command from `<target>`, reading `${CLAUDE_SKILL_DIR}` as `<target>/skills/pr`, and attaching no screenshots. Its guidance is:

- Start the body with this alert, verbatim:

```markdown
> [!IMPORTANT]
> Merge this PR with a merge commit. Squash or rebase merging drops upstream's history, and the next `/graft:update` re-conflicts.
```

- Require as listed items what v1 changes, each conflict and how it was resolved, each interstock fix, each setting's answer, and each review finding acted on.
- When the user went on past an `npm run test:site` failure, require a note that it fails and that deploys fail until it passes.
- When no review ran, the Graft line is `_Graft: validated, not AI-reviewed._`.

Then go back to `main` and clear the mark as `### Stop` says, even when the PR wasn't raised. Say that the PR needs merging with a merge commit, and that `/graft:update` finishes the upgrade after that.

### Finish an interstock

Follow `### Newer commits on main` with `v1-staging` as `<base>`. Then create `v1` from `v1-staging`.

```bash
git -C <target> push origin refs/remotes/origin/v1-staging:refs/heads/v1
git -C <target> fetch origin
```

Then follow `### Switch to v1` and `### Make v1 the default`.

### Make v1 the default

```bash
gh repo view <origin-repo> --json defaultBranchRef --jq .defaultBranchRef.name
```

When it isn't `v1`, change it.

```bash
gh repo edit <origin-repo> --default-branch v1
```

For an interstock, when `origin` still has `v1-staging` and the first command below succeeds, delete it.

```bash
git -C <target> merge-base --is-ancestor refs/remotes/origin/v1-staging refs/remotes/origin/v1
git -C <target> push origin --delete refs/heads/v1-staging
```

For a publishing interstock whose default branch is `v1`, when `gh run list --workflow pages.yml --branch v1 --status success --limit 1 -R <origin-repo>` lists no run, ask the user to add `v1` to the allowed branches of the `github-pages` environment, in the repo's Settings under Environments. Once they have, run the Pages workflow, and read its result as `## Publish the simulator` in `<target>/interstock.md` does.

```bash
gh workflow run pages.yml -R <origin-repo> --ref v1
```

When all of this is done, clear the mark with the first command. When a step has to wait, such as for a repo admin, say what is left and who does it, and run the second: the next `/graft:update` tries it again, and nothing else is held up.

```bash
git -C <target> config --local --unset graft.pending
git -C <target> config --local graft.pending "waiting main v1"
```

## Undo

Follow this section when the user asks to go back. `v1` stays, here and on `origin`, and a later upgrade merges newer commits on `main` into it.

With a clean tree, switch back. When that fails because there is no `main` here or on `origin`, say there is no earlier version to go back to, and stop.

```bash
git -C <target> switch --no-guess main || git -C <target> switch --track origin/main
```

Then restore the default branch, and clear `graft.pending` when it is set.

```bash
gh repo edit <origin-repo> --default-branch main
```

Say that mods and settings changed on `v1` stay there. When the target is `~/.my-graft`, ask the user to run `/reload-plugins`.

## Report

- That the clone is on `v1`, or the PR's URL and what is left to do.
- What changed in the user's setup: the branch, the default branch, and each part of `## What changes` that applies.
- Each conflict and how it was resolved, and each mod revised or dropped.
- Each review finding acted on, and each interstock fix.
- Each removed setting: kept as a mod, dropped, or left in the file and why.
- Each file in the current repo that still sets a removed setting.
- That the user can ask to undo the upgrade and go back to `main`.
- When the target is `~/.my-graft`, ask the user to run `/reload-plugins`.
