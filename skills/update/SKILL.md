---
name: update
description: Merges the latest Graft from upstream into your clone, keeping your mods, reviews the merge when the registry has mods, and pushes it to your Graft repo, or raises a PR for an interstock or pleb/graft. Asks before merging unless the arguments, or update.mode when they name no mode, say auto. Then offers a new version of Graft when there is one, or the v1 beta when the arguments name next.
argument-hint: "[next] [mode: ask (default) | auto]"
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../settings.ts *)
---

You bring `<target>` up to date with Graft and keep the user's mods.

Read `${CLAUDE_SKILL_DIR}/../common.md` and follow its sections `## Ask the user`, `## Command failures`, `## Settings`, `## Target clone`, `## Mod registry`, `## Personal clone` and `## Publish the change`.

When that file has no `## Sync the clone`, `~/.my-graft` has moved to a new version since this session loaded Graft. Stop, and ask the user to run `/reload-plugins`, then `/graft:update` again with the same arguments.

Once `## Target clone` sets `<target>`, get settings.

```bash
node ${CLAUDE_SKILL_DIR}/../settings.ts <target>
```

**Arguments:** $ARGUMENTS

## Sync

Follow common.md's `## Claude Code version`, then its `## Sync the clone`.

## Migrate plans

Run this step when the target is `~/.my-graft`, `~/.my-graft/.claude/plans/` holds files, and `git -C ~/.my-graft check-ignore -q .claude/graft/.probe.md` succeeds. Move each file there that `git -C ~/.my-graft ls-files` does not list (ignored ones included) to the same relative path under `~/.my-graft/.claude/graft/plans/`, creating folders. When that path exists, add `-2`, `-3` and so on before the extension; never overwrite. Tell the user each moved file's new path.

## Check upstream

`upstream` is where the target gets Graft from: `pleb/graft`, or an interstock (an organisation's copy of Graft). Use it as it is. When the target has no `upstream` remote, add the URL in `<target>/agent-install.md`'s `remote add upstream` command, or `https://github.com/pleb/graft.git` when that URL is the target's `origin`.

```bash
git -C <target> remote add upstream <url>
```

Fetch Graft and list what is new.

```bash
git -C <target> fetch --prune upstream
git -C <target> log --oneline HEAD..upstream/main
```

When `upstream` has no `main`, go to `## Newer version`.

The target is an interstock when the registry is `INTERSTOCK-MODS.md`.

With nothing new, say Graft is up to date and go to `## Newer version`.

Otherwise, summarise the incoming changes in a few lines from the commit subjects and the files they change.

```bash
git -C <target> diff --stat HEAD...upstream/main
```

The mode is `ask` or `auto` from the arguments, else `update.mode`. With `ask`, ask before merging.

Follow common.md's `## Personal clone`. For a shared stock, check that `origin` allows merge commits.

```bash
gh repo view <origin-repo> --json mergeCommitAllowed
```

When it is `false`, ask the user to enable merge commits on the repo, then check again; stop if they decline.

## Merge

Merge Graft into the clone without committing.

```bash
git -C <target> merge --no-ff --no-commit upstream/main
```

When the registry is `MODS.md`, mirror upstream's `site/`.

```bash
git -C <target> rm -rfq --ignore-unmatch -- site
```

Only when `git -C <target> cat-file -e upstream/main:site` succeeds, restore it from upstream.

```bash
git -C <target> restore --source=upstream/main --staged --worktree -- site
```

In an interstock, `site/` merges under the mod rule below like any other file. Merge, never rebase.

For the rest of the update, follow `<target>/AGENTS.md` (paths relative to the clone) if it exists, resolving it first if it is conflicted. For an interstock, resolve a conflicted `<target>/interstock.md` next.

For each conflicted file, list the mods that changed it.

```bash
git -C <target> log --no-merges --format=%s upstream/main..HEAD -- <file>
```

This prints their Change names, and the registry gives their intent. Resolve the file so upstream's change lands and each mod's intent still holds. Ask when both cannot hold, when no mod explains the clone's side, or when upstream now does what a mod did (offer to drop the mod and its row). `auto` never skips these questions. Record the conflicted files and each decision the user makes.

For an interstock, step 3 of the merged `interstock.md` also explains the clone's side. Where it alone explains a hunk, take upstream's side. Where the hunk also carries a mod's content, resolve it by the mod rule above.

To stop at any point before the commit, clear the merge and any fixes, including new files.

```bash
git -C <target> reset --hard
git -C <target> clean -fd
```

This is safe because Sync required a clean tree. (`merge --abort` can refuse once a fix is on disk.)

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
git -C <target> diff --cached upstream/main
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

Commit the merge.

```bash
git -C <target> add -A
git -C <target> commit --no-edit
```

Staging everything is safe because Sync required a clean tree.

Then follow common.md's `## Publish the change` with the branch `graft/update-<YYYY-MM-DD>` (today's date) and this PR guidance:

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

When `origin` and `upstream` are the same repo, go to `## Report`, after telling a user whose arguments name `next` that this clone's versions are its own branches, and that running `/graft:update next` outside this clone offers the beta for `~/.my-graft`.

When the arguments name `next`, look for the v1 beta.

```bash
git -C <target> rev-parse --verify --quiet refs/remotes/upstream/next
git -C <target> show refs/remotes/upstream/next:agent-upgrade.md | head -n 1
```

When the second prints `# Upgrade to v1`, `<newer>` is `next`: go on to the check on `HEAD`. Otherwise, tell the user why `next` isn't offered, then go to `## Report`:

- The first prints nothing: `upstream` has no `next`. When `upstream` is an interstock, its caretaker has to run `/graft:update next` there first.
- The second names a later version, such as `# Upgrade to v2`: they need to upgrade to v1 instead, with plain `/graft:update`.
- The second prints anything else, or nothing: `next`'s `agent-upgrade.md` is missing or can't be used.

When the arguments don't name `next`, list the versions that can be offered, lowest first.

```bash
git -C <target> for-each-ref --format='%(refname:lstrip=3)' 'refs/remotes/upstream/v[1-9]*' | grep -E '^v[1-9][0-9]*$' | sort -k 1.2n | while read -r branch; do
  if [ "$(git -C <target> show "refs/remotes/upstream/${branch}:agent-upgrade.md" 2>/dev/null | head -n 1)" = "# Upgrade to $branch" ]; then printf '%s\n' "$branch"; fi
done
```

The first is `<newer>`. With none, go to `## Report`.

Unless `upstream` has no `main`, check that `HEAD` holds all of it.

```bash
git -C <target> merge-base --is-ancestor refs/remotes/upstream/main HEAD
```

When it exits 1, say that `<newer>` is offered once this update is in or, for a shared stock, once its PR is merged and `/graft:update` runs again. When `<newer>` is `next`, tell the user to run `/graft:update next` then. Then go to `## Report`.

Read the upgrade.

```bash
git -C <target> show refs/remotes/upstream/<newer>:agent-upgrade.md
```

Show the user its `## What changes` in full, then ask **Upgrade to <newer>** or **Stay**, in `auto` too. To stay changes nothing. To upgrade, follow the rest of that file from its `## Before you start`, then report what its `## Report` lists as well.

## Finish a stopped upgrade

Sync read `<to>` from `graft.pending`. Tell the user what was left unfinished, then read the upgrade.

```bash
git -C <target> fetch --prune upstream
git -C <target> show refs/remotes/upstream/<to>:agent-upgrade.md
```

When it can't be read or its first line isn't `# Upgrade to <to>` (`# Upgrade to v1` when `<to>` is `next`), say so, ask whether to clear `graft.pending`, and stop.

```bash
git -C <target> config --local --unset graft.pending
```

Otherwise, follow it from its `## Before you start`, then go to `## Report`.

## Report

- What came in from upstream.
- Each conflict and how it was resolved.
- For an interstock, each compliance fix, or that compliance was skipped because the merged clone has no `interstock.md`.
- Mods revised or dropped, with their registry rows.
- Review findings acted on, with their fixes.
- For a shared stock, the PR URL and that it needs merging with a merge commit, not squash or rebase. When no PR was raised, the branch, with the PR guidance above (the Graft line chosen and the items filled in) as the arguments to pass to `/graft:pr`.
- When `## Personal clone` set the gh default, say so.
- The version the clone is on, when it changed, or the version offered and declined.
- When the target is `~/.my-graft` and Sync, the update or an upgrade changed it, ask the user to run `/reload-plugins`.
