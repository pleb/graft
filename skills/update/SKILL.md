---
name: update
description: Merges the latest Graft from upstream into your clone, keeping your mods, reviews the merge when the registry has mods, and pushes it to your Graft repo, or raises a PR for an interstock or pleb/graft. Asks before merging unless the arguments, or update.mode when they name no mode, say auto. Offers a new version of Graft when there is one, or moves to the version the arguments name.
argument-hint: "[<version>] [mode: ask (default) | auto]"
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../settings.ts *), Bash(node ${CLAUDE_SKILL_DIR}/../catalog-diff.ts *)
---

You bring `<target>` up to date with Graft and keep the user's mods.

Read `${CLAUDE_SKILL_DIR}/../common.md` and follow its sections `## Ask the user`, `## Command failures` and `## Settings`. Read `${CLAUDE_SKILL_DIR}/../common-clone.md` and follow its sections `## Claude Code version`, `## Target clone`, `## Mod registry`, `## Sync the clone`, `## Personal clone` and `## Publish the change`.

Once `## Target clone` sets `<target>`, get settings.

```bash
node ${CLAUDE_SKILL_DIR}/../settings.ts <target>
```

**Arguments:** $ARGUMENTS

The arguments may name the version to move to, `<wanted>`: `next`, or `v` and a number (`v[1-9][0-9]*`). Stop when they name one in another form.

## Sync

When the target isn't `~/.my-graft` and `git -C <target> config --local --get graft.pending` prints no `upgrade` or `switch`, read the branch of the clone Graft runs from.

```bash
git -C ~/.my-graft branch --show-current
```

When both clones are on `main` or a numbered version, and the target's number is higher (compared as numbers, with `main` as 0), stop and tell the user to upgrade `~/.my-graft` first, by running `/graft:update` outside the target.

Follow common-clone.md's `## Claude Code version`, then its `## Sync the clone`.

## Migrate plans

Run this step when the target is `~/.my-graft`, `~/.my-graft/.claude/plans/` holds files, and `git -C ~/.my-graft check-ignore -q .claude/graft/.probe.md` succeeds. Move each file there that `git -C ~/.my-graft ls-files` does not list (ignored ones included) to the same relative path under `~/.my-graft/.claude/graft/plans/`, creating folders. When that path exists, add `-2`, `-3` and so on before the extension; never overwrite. Tell the user each moved file's new path.

## Check upstream

`upstream` is where the target gets Graft from: `pleb/graft`, or an interstock (an organisation's copy of Graft). Use it as it is. When the target has no `upstream` remote, add the URL in `<target>/agent-install.md`'s `remote add upstream` command, or `https://github.com/pleb/graft.git` when that URL is the target's `origin`.

```bash
git -C <target> remote add upstream <url>
```

Fetch Graft and check that `upstream` serves `<version>`.

```bash
git -C <target> fetch --prune upstream
git -C <target> rev-parse --verify --quiet refs/remotes/upstream/<version>
```

When the second command exits 1 and `<version>` is `main`, go to `## Newer version`. When it exits 1 on any other branch, stop. Say this upstream doesn't serve `<version>`, and list the version branches it has, ignoring names that only resemble a version.

```bash
git -C <target> for-each-ref --format='%(refname:lstrip=3)' refs/remotes/upstream/next 'refs/remotes/upstream/v[1-9]*'
```

On `next`, follow `## Leave next` before going on.

List what is new.

```bash
git -C <target> log --oneline HEAD..upstream/<version>
```

The target is an interstock when the registry is `INTERSTOCK-MODS.md`.

With nothing new, say Graft is up to date and go to `## Newer version`.

Otherwise, summarise the incoming changes in a few lines from the commit subjects and the files they change.

```bash
git -C <target> diff --stat HEAD...upstream/<version>
```

The mode is `ask` or `auto` from the arguments, else `update.mode`. With `ask`, ask before merging.

Follow common-clone.md's `## Personal clone`. For a shared stock, check that `origin` allows merge commits.

```bash
gh repo view <origin-repo> --json mergeCommitAllowed
```

When it is `false`, ask the user to enable merge commits on the repo, then check again; stop if they decline.

## Leave next

Skip this section when `origin` and `upstream` are the same repo, or `<wanted>` is `next`.

When the arguments name another `<wanted>`, follow `## Switch version`, then go to `## Report`. Otherwise, find the highest version that holds the work on `next` that the clone has.

```bash
git -C <target> for-each-ref --format='%(refname:lstrip=3)' 'refs/remotes/upstream/v[1-9]*' | grep -E '^v[1-9][0-9]*$' | sort -k 1.2nr | while read -r branch; do
  if [ "$(git -C <target> show "refs/remotes/upstream/${branch}:agent-upgrade.md" 2>/dev/null | head -n 1)" = "# Upgrade to $branch" ]; then
    if [ -z "$(git -C <target> merge-base --all HEAD refs/remotes/upstream/next | git -C <target> rev-list --stdin "^refs/remotes/upstream/$branch")" ]; then printf '%s\n' "$branch"; break; fi
    printf 'past %s\n' "$branch"
  fi
done
```

When a line is a version alone, follow `## Switch version` with it as `<wanted>`. When the user stays on `next`, carry on with `## Check upstream`; otherwise, go to `## Report`.

When it prints only lines starting `past`, say in one line that the first one's version is out, that this clone is past it, and that a later version will be offered. Then carry on with `## Check upstream`.

## Merge

Record the pre-merge OID for `## Key survival`.

```bash
git -C <target> rev-parse HEAD
```

Merge Graft into the clone without committing.

```bash
git -C <target> merge --no-ff --no-commit upstream/<version>
```

When the registry is `MODS.md`, mirror upstream's `site/`.

```bash
git -C <target> rm -rfq --ignore-unmatch -- site
```

Only when `git -C <target> cat-file -e upstream/<version>:site` succeeds, restore it from upstream.

```bash
git -C <target> restore --source=upstream/<version> --staged --worktree -- site
```

In an interstock, `site/` merges under the mod rule below like any other file. Merge, never rebase.

For the rest of the update, follow `<target>/AGENTS.md` (paths relative to the clone) if it exists, resolving it first if it is conflicted. For an interstock, resolve a conflicted `<target>/interstock.md` next.

For each conflicted file, list the mods that changed it.

```bash
git -C <target> log --no-merges --format=%s upstream/<version>..HEAD -- <file>
```

This prints their Change names, and the registry gives their intent. Resolve the file so upstream's change lands and each mod's intent still holds. Ask when both cannot hold, when no mod explains the clone's side, or when upstream now does what a mod did (offer to drop the mod and its row). `auto` never skips these questions. Record the conflicted files and each decision the user makes.

For an interstock, step 3 of the merged `interstock.md` also explains the clone's side. Where it alone explains a hunk, take upstream's side. Where the hunk also carries a mod's content, resolve it by the mod rule above.

Once the merge is resolved, whether or not anything conflicted, run `## Key survival`.

To stop at any point before the commit, clear the merge and any fixes, including new files.

```bash
git -C <target> reset --hard
git -C <target> clean -fd
```

This is safe because Sync required a clean tree. (`merge --abort` can refuse once a fix is on disk.)

## Key survival

Check that the merge kept every settings catalog key upstream did not remove.

```bash
node ${CLAUDE_SKILL_DIR}/../catalog-diff.ts survival <target> <pre-merge OID> upstream/<version>
```

It prints a JSON array with each lost key, the pre-merge `file` holding the catalog, and the key's `row` there. Skip a key whose row the user chose to drop in a Merge decision or an approved Review fix. Restore every other key's row in `<target>/skills/settings-catalog.md`, or in `<target>/skills/common.md`'s `## Settings` table when the target has no `settings-catalog.md`, in that table's columns, asking first when no mod explains the key. When the script fails, show its error and ask whether to go on without the check or stop.

## Interstock compliance

Run this step for an interstock. When the merged clone has no `interstock.md`, skip it.

Make each property in step 3 of `<target>/interstock.md` true, reading `<dir>` as `<target>` and `<owner>/<repo>` as `<origin-repo>`. Never create the registry, commit or push here.

For the install command's form, read the pre-merge install command under `## Install`.

```bash
git -C <target> show HEAD:README.md
```

When it names `<origin-repo>`, use its form. Otherwise read the repo's visibility; anything but `PUBLIC` is private.

```bash
gh repo view <origin-repo> --json visibility
```

Ask before a fix that would undo a registry mod's intent. Record each compliance fix.

## Review

Run this step when the registry has at least one mod row. Stage everything.

```bash
git -C <target> add -A
```

Run `graft:reviewer` and `graft:adversarial-reviewer` in parallel, both on `common.reviewerModel`, else Opus. The target is the staged merge against upstream, with `<target>` by absolute path and the conflicted files named. The intent is the registry rows, the Merge decisions, and that upstream's incoming changes land intact. For an interstock, it also includes step 3 of the merged `interstock.md` and the compliance fixes. Unless the target is a publishing interstock (`gh variable get GRAFT_SIMULATOR -R <origin-repo>` prints `publish`), tell the reviewers and the worker that `site/`, `npm run test:site` and type errors confined to `site/` are out of scope.

```bash
git -C <target> diff --cached upstream/<version>
```

Weigh the findings and send fixes to a `graft:worker`, which leaves them in the uncommitted merge. Ask the user before a fix that changes a mod's behaviour or reverses a Merge decision. Record the findings acted on and their fixes.

## Validate

Check the marketplace, the plugin manifest, and every agent and skill.

```bash
claude plugin validate --strict <target>
```

For a publishing interstock, also check the simulator.

```bash
(cd <target> && npm ci && npm run test:site)
```

When Node 24 or `npm ci` is unavailable, say so and ask whether to go on.

If `claude plugin validate` fails, fix what the merge broke, or ask the user. If `npm run test:site` fails, ask whether to fix the scenarios now or go on. If the user chooses to stop, clear the clone as Merge says.

## Commit and push

Run `## Key survival` again, then commit the merge.

```bash
git -C <target> add -A
git -C <target> commit --no-edit
```

Staging everything is safe because Sync required a clean tree.

Then follow common-clone.md's `## Publish the change` with the branch `graft/update-<YYYY-MM-DD>` (today's date) and this PR guidance:

- Start the body with this alert, verbatim:

```markdown
> [!IMPORTANT]
> Merge this PR with a merge commit. Squash or rebase merging drops upstream's history, and the next `/graft:update` re-conflicts.
```

- Require as listed items the incoming changes, each conflict resolution, each compliance fix, and each review finding acted on with its fix.
- When the user went on past a `test:site` failure, require a note that `npm run test:site` fails and deploys fail until the scenarios pass.
- When Review ran, keep the PR skill's Graft line; otherwise the Graft line is `_Graft: validated, not AI-reviewed._`.

## Newer version

Run this step after an update, when nothing was new, and when the user declined the merge.

When `origin` and `upstream` are the same repo, there is no version to offer: its versions are its own branches. When the arguments name `<wanted>`, give `git -C <target> switch --no-overwrite-ignore --no-guess <wanted> || git -C <target> switch --no-overwrite-ignore --track origin/<wanted>`. Go to `## Report`.

On `next`, go to `## Report`.

Go on only when `HEAD` holds all of `upstream/<version>`, or `upstream` has no `main` and `<version>` is `main`. Otherwise, go to `## Report`, and say that a new version is offered once this update is in or, for a shared stock, once its PR is merged and `/graft:update` runs again.

```bash
git -C <target> merge-base --is-ancestor refs/remotes/upstream/<version> HEAD
```

When `<wanted>` is `<version>`, go to `## Report`.

When `<wanted>` is `next` and `upstream` doesn't serve it, say so, and go to `## Report`. When `upstream` is an interstock, also say that its caretaker has to run `/graft:update next` there first. When `upstream` serves it:

- From a numbered version, follow `## Switch version`, then go to `## Report`.
- From `main`, when this prints `# Upgrade to v1`, `<newer>` is `next`: skip the list and go on from where the upgrade is read. When it prints anything else, or nothing, tell the user to upgrade to a numbered version first, with plain `/graft:update`, and go to `## Report`.
  ```bash
  git -C <target> show refs/remotes/upstream/next:agent-upgrade.md | head -n 1
  ```

List the versions that can be offered, lowest first. `<number>` is `<version>`'s number, or 0 for `main`.

```bash
git -C <target> for-each-ref --format='%(refname:lstrip=3)' 'refs/remotes/upstream/v[1-9]*' | grep -E '^v[1-9][0-9]*$' | sort -k 1.2n | while read -r branch; do
  if [ "${branch#v}" -gt <number> ] && [ "$(git -C <target> show "refs/remotes/upstream/${branch}:agent-upgrade.md" 2>/dev/null | head -n 1)" = "# Upgrade to $branch" ]; then printf '%s\n' "$branch"; fi
done
```

The first is `<newer>`, even when `<wanted>` is a later one. With none, go to `## Report`. When `<wanted>` isn't listed, don't offer an upgrade: say that `upstream` doesn't offer it or, for a number below `<version>`'s, that the clone is past it, and go to `## Report`.

Read the upgrade.

```bash
git -C <target> show refs/remotes/upstream/<newer>:agent-upgrade.md
```

Show the user its `## What changes` in full, then ask **Upgrade to <newer>** or **Stay on <version>**, in `auto` too. To stay changes nothing. To upgrade, follow the rest of that file from its `## Before you start`, then report what its `## Report` lists as well. When `<wanted>` is a later version, tell the user to run `/reload-plugins`, then `/graft:update <wanted>` again.

## Finish a stopped upgrade

Sync read `<from>` and `<to>` from `graft.pending`. Fetch `upstream` as `## Check upstream` does, run `git -C <target> fetch --prune origin`, and tell the user what was left unfinished. When `upstream` no longer has `<to>` or, for an upgrade, the first line of its `agent-upgrade.md` isn't `# Upgrade to <to>` (`# Upgrade to v1` when `<to>` is `next`), say so, ask whether to clear `graft.pending`, and stop.

**`upgrade`.** Follow `refs/remotes/upstream/<to>:agent-upgrade.md` from its `## Before you start`, then go to `## Report`.

**`switch`.** Look at the clone.

```bash
git -C <target> config --local --get graft.switching
git -C <target> branch --show-current
git -C <target> status --short --untracked-files=all
git -C <target> rev-parse --verify --quiet MERGE_HEAD
```

When the first prints `true`, finish `### Change branch` in `refs/remotes/upstream/v1:agent-upgrade.md` after its switch, then run these again.

With changed files on a branch other than `<to>`, `<from>` or one starting `graft/main-into-<from>`, stop and ask the user to commit or stash them. With changed files or a merge in progress on one of those, list every changed file and ask:

- **Continue**, offered on `<to>` when the last command prints a commit: resolve and commit that merge. When it is the tip of `refs/heads/<from>`, it is the first merge in `### Make the switch`; otherwise it is the one in `## Merge`, and goes through to `## Commit and push`'s commit.
- **Discard these files**: clear them as `## Merge` says.
- **Leave them**: stop, changing nothing.

For a shared stock, look for this switch's own PR: its branch starts `graft/update-`, and the second command succeeds for its head.

```bash
gh pr list -R <origin-repo> --base <to> --state open --limit 100 --json url,headRefName,headRefOid
git -C <target> merge-base --is-ancestor refs/heads/<from> <headRefOid>
```

With one, switch to `<to>` with the command below, finish `### Make the switch` from where it makes the branch the default, and go to `## Report` with that PR. Otherwise, when the clone isn't on `<to>`, go back to `<from>`.

```bash
git -C <target> switch --no-overwrite-ignore --no-guess <branch>
```

Then follow `### Make the switch` with `<from>` as `<version>` and `<to>` as `<wanted>`, and go to `## Report`.

**`waiting`.** When the clone isn't on `<to>`, clear `graft.pending`. Otherwise, try what is left: the `### Make <number> the default` section of `refs/remotes/upstream/<to>:agent-upgrade.md`, where `<number>` is the version its first line names. When it still can't be done, ask **Remind me next time** or **Drop it**, which clears `graft.pending`.

```bash
git -C <target> config --local --unset graft.pending
```

## Switch version

This moves the clone from `<version>` to `<wanted>`, where one of them is `next`. When `refs/remotes/upstream/<wanted>` doesn't exist, say so and stop. When git says a switch or a fast-forward would overwrite an untracked file, it is one this branch ignores and the other tracks: name each file, ask the user to move it out of the clone or rename it, then run the same command again.

```bash
git -C <target> fetch --prune origin
```

From `next`, check that `<wanted>` holds the work on `next` that the clone has.

```bash
git -C <target> merge-base --all HEAD refs/remotes/upstream/next | git -C <target> rev-list --stdin "^refs/remotes/upstream/<wanted>"
```

When this prints anything, stop, and say that `<wanted>` is older than the clone. `<branch>`, the version to go back to, is the newest one the first command below names, when the clone or `origin` still has it. Otherwise, it is the one the second prints, the highest that either has.

```bash
git -C <target> log --walk-reflogs --format=%gs --grep-reflog='checkout: moving from .* to next$' HEAD
git -C <target> for-each-ref --format='%(refname:lstrip=-1)' 'refs/heads/v[1-9]*' 'refs/remotes/origin/v[1-9]*' | grep -E '^v[1-9][0-9]*$' | sort -k 1.2n | tail -n 1
```

Give `git -C <target> switch --no-overwrite-ignore --no-guess <branch> || git -C <target> switch --no-overwrite-ignore --track origin/<branch>`, with `gh repo edit <origin-repo> --default-branch <branch>` for a personal clone. With no `<branch>`, and a `main` on `origin`, say that asking to undo the upgrade takes the clone back to `main`.

Show what comes in.

```bash
git -C <target> log --oneline HEAD..refs/remotes/upstream/<wanted>
git -C <target> diff --stat HEAD...refs/remotes/upstream/<wanted>
```

Say that this makes `<wanted>` the default branch of `<origin-repo>`, except for an interstock moving to `next`. Say that `next` can break at any time or, from `next`, that staying can take the clone past `<wanted>`. Ask **Move to <wanted>** or **Stay on <version>**, in `auto` too. For a shared stock whose `origin` doesn't have `<wanted>`, the question also says that `<wanted>` is pushed there without a PR, where colleagues can get it straight away.

### Make the switch

For a shared stock, first follow common-clone.md's `## Personal clone` and the merge commit check in `## Check upstream`, if this run hasn't.

When the clone has `<wanted>`, list the commits only it has. Leave out `refs/remotes/origin/<wanted>` when `origin` doesn't have it.

```bash
git -C <target> log --oneline refs/heads/<wanted> --not refs/remotes/origin/<wanted> refs/heads/<version> refs/remotes/upstream/<wanted>
```

When it prints any, show them and ask whether to publish them with the switch. On a resumed switch, say that a merge there may be the switch's own. On a no, a first run stops, changing nothing. A resumed switch goes back to `<version>`, clears `graft.pending`, then stops.

```bash
git -C <target> switch --no-overwrite-ignore --no-guess <version>
git -C <target> config --local --unset graft.pending
```

Mark the switch as unfinished.

```bash
git -C <target> config --local graft.pending "switch <version> <wanted>"
```

From `next`, unless a resumed switch was already on `<wanted>`:

1. Bring in what `origin` has. When that can't fast-forward, merge `origin/next` as Sync says.
   ```bash
   git -C <target> fetch origin
   git -C <target> merge --ff-only --no-overwrite-ignore refs/remotes/origin/next
   ```
2. Offer what changed on the clone's `main` since it moved. Skip this when `origin` has no `main`, or when this doesn't print a commit.
   ```bash
   git -C <target> log --topo-order --format=%H --grep='^Graft-ported-main: ' refs/heads/next --not --remotes=upstream
   ```
   Read `git -C <target> show refs/remotes/upstream/v1:agent-upgrade.md` and follow its `### Newer changes on main`. When that raises a PR, fails to raise it, or names an open one, clear `graft.pending` and stop: say that the PR has to be merged into `next` first, then `/graft:update` run again.
3. Repeat step 1, then the check in `## Switch version`. When the check prints anything, clear `graft.pending` and stop on `next`: say that `next` now has work `<wanted>` doesn't.

When neither the clone nor `origin` has `<wanted>`, create it from the clone's branch.

```bash
git -C <target> switch --no-overwrite-ignore --no-track -c <wanted> refs/heads/<version>
```

When either has it, switch to it, and bring in `refs/remotes/origin/<wanted>` the same way when `origin` has it. Then merge the clone's branch into it. Resolve conflicts as `## Merge` says, with `<wanted>..<version>` as the range that lists the mods, and commit unless the merge says `Already up to date`.

```bash
git -C <target> switch --no-overwrite-ignore --no-guess <wanted> || git -C <target> switch --no-overwrite-ignore --track origin/<wanted>
git -C <target> merge --ff-only --no-overwrite-ignore refs/remotes/origin/<wanted>
git -C <target> merge --no-ff --no-commit refs/heads/<version>
git -C <target> commit --no-edit
```

From here, `<version>` is the branch switched to. Go through `## Merge` to `## Commit and push`, skipping to the push when the merge is `Already up to date`. For an interstock, that skip still runs `## Interstock compliance`, and commits what it changed with `git -C <target> commit -am "Follow <version>"`. For a shared stock whose `origin` doesn't have the branch, push it with `git -C <target> push --set-upstream origin refs/heads/<version>` in place of a PR. When it has the branch and `git -C <target> log --oneline refs/remotes/origin/<version>..HEAD` doesn't print anything, don't raise a PR. When the user stops, list every changed file and ask before clearing them as `## Merge` says, then switch back to the branch the clone was on and clear `graft.pending`. When they keep the files, leave both as they are.

For an interstock now on `next`, clear `graft.pending`. Otherwise, make the branch the default: follow the `### Make <number> the default` section of `refs/remotes/upstream/<version>:agent-upgrade.md`, where `<number>` is the version its first line names, with `<version>` as `<to>` and the version the clone came from as `<came-from>`.

## Report

- What came in from upstream.
- Each conflict and how it was resolved.
- For an interstock, each compliance fix, or that compliance was skipped because the merged clone has no `interstock.md`.
- Mods revised or dropped, with their registry rows.
- Review findings acted on, with their fixes.
- For a shared stock, the PR URL and that it needs merging with a merge commit, not squash or rebase. When no PR was raised, the branch, with the PR guidance above (the Graft line chosen and the items filled in) as the arguments to pass to `/graft:pr`.
- When `## Personal clone` set the gh default, say so.
- When `### Newer changes on main` ran, each mod brought, left behind or failed, each file it excluded, and its PR.
- The version the clone is on, when it changed, or the version offered and declined.
- When the target is `~/.my-graft` and Sync, the update, an upgrade or a switch changed it, ask the user to run `/reload-plugins`.
