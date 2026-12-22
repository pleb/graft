---
name: update
description: Merges the latest Graft from upstream into your clone, keeping your mods, reviews the merge when the registry has mods, and pushes it to your Graft repo, or raises a PR for an interstock or pleb/graft. Asks before merging unless the arguments, or update.mode when they name no mode, say auto.
argument-hint: "[mode: ask (default) | auto]"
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

## Sync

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

When the second command exits 1, stop. Say this upstream doesn't serve `<version>`, and list the version branches it has, ignoring names that only resemble a version.

```bash
git -C <target> for-each-ref --format='%(refname:lstrip=3)' refs/remotes/upstream/next 'refs/remotes/upstream/v[1-9]*'
```

List what is new.

```bash
git -C <target> log --oneline HEAD..upstream/<version>
```

The target is an interstock when the registry is `INTERSTOCK-MODS.md`.

With nothing new, say Graft is up to date and stop. If Sync pulled any commits and the target is `~/.my-graft`, first ask the user to run `/reload-plugins`.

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

## Report

- What came in from upstream.
- Each conflict and how it was resolved.
- For an interstock, each compliance fix, or that compliance was skipped because the merged clone has no `interstock.md`.
- Mods revised or dropped, with their registry rows.
- Review findings acted on, with their fixes.
- For a shared stock, the PR URL and that it needs merging with a merge commit, not squash or rebase. When no PR was raised, the branch, with the PR guidance above (the Graft line chosen and the items filled in) as the arguments to pass to `/graft:pr`.
- When `## Personal clone` set the gh default, say so.
- When the target is `~/.my-graft`, ask the user to run `/reload-plugins`.
