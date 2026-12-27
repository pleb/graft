# Upgrade to v1

This upgrades a Graft clone from `main`, the line before versions, to `<to>`: `v1`, or `next`, its beta. Each later version's file replaces this one and covers only the step from the version before it.

You are the agent running `/graft:update`, and the user has said yes to `## What changes`. This file is the whole procedure. Don't apply a rule from the skill that sent you here where the two differ. After compaction, read it again with `git -C <target> show upstream/<to>:agent-upgrade.md`.

- `<target>` is the clone `/graft:update` is running on.
- `<to>` is the version in `graft.pending` when that reads `upgrade main <to>`, otherwise the one the user chose.
- `<origin-repo>` is the `owner/repo` of the clone's `origin`. Compare `owner/repo` case-insensitively, whatever the URL form.
- The clone is an interstock (an organisation's copy of Graft) when `INTERSTOCK-MODS.md` on `main` names `<origin-repo>`; otherwise it is a personal clone. Read it with `git -C <target> show refs/remotes/origin/main:INTERSTOCK-MODS.md`, never from the working tree. When it names another repo and `<origin-repo>` isn't named `my-graft`, ask which kind it is. The registry, which records its mods, is `INTERSTOCK-MODS.md` for an interstock and `MODS.md` for a personal clone.
- `<other>` is `next` when `<to>` is `v1`, and `v1` when `<to>` is `next`.
- `<work>` is the branch the upgrade is made on: `<to>`, except for an interstock going to `v1`, where it is `graft/upgrade-v1` (or, when there are several, the one with the highest `-2`, `-3` ending).
- `<upstream-main>` is `refs/remotes/upstream/main` or, when `upstream` has no `main`, `refs/remotes/upstream/<to>`.

Ask every question with `AskUserQuestion`, whatever the mode. If a command fails, help the user resolve it, then carry on. When git says an untracked file would be overwritten, it is one the user's branch ignores and the other branch tracks: name each file, ask the user to move it out of the clone or rename it, then run the same command again. Pass each commit message through a quoted heredoc, as `### Start` does. Never merge `main`, and never rebase, force-push, delete or reset a branch that holds commits, except where a step here says to delete one.

## What changes

**Thank you.** You've been using Graft since before it had versions. The way you've used it, and what you've told us, shaped and refined what's in v1.

**What v1 does:**

- **One process that ends in a pull request.** Start wherever suits the work: research, a plan, a roadmap, or straight to a branch. They all lead to a PR.
- **Less context, and better recovery from compaction.** Commands read only the rules they need, and long runs read them again after Claude Code compacts the conversation.
- **Fewer settings.** Six are gone. `/graft:modify` can do what they did, and fit it to how you work.
- **New docs.** Guides to choosing a workflow, working across repos, sharing Graft with a team and fixing problems, and a page of `/graft:modify` prompts to copy.
- **PRs with screenshots.** Orchestrate and execute raise a PR when they finish, with screenshots when a UI changes. Say `no PR` to skip it.
- **Checks run for you.** An agent runs the manual checks it can and lists the rest. It asks before anything that affects something outside your repo.
- **Versions, and a way back.** Breaking changes wait for the next version, and you see them before you upgrade. Your `main` branch stays as it is.

**If you're moving to `next`,** this is the v1 beta. It can break, and it changes often. Tell us what goes wrong at https://github.com/pleb/graft/issues. `/graft:update` offers you v1 once it's out.

**Your mods.** You start from a clean copy and pick which mods to bring. Graft rebuilds each one to fit the new version.

**Finished plans.** Graft leaves them where they are. You're asked whether to have them backed up or deleted.

**Your GitHub repo.** `main` stays where it is, on this machine and on GitHub.

- Your own copy: the upgrade pushes the new branch, `next` or `v1`, and makes it the repo's default, so a new machine gets it.
- A team copy (an interstock) moving to `next`: the upgrade pushes a `next` branch without a pull request. `main` stays the default branch, and colleagues stay on it until they choose `next`.
- A team copy moving to `v1`: the upgrade is a pull request into a `v1-staging` branch. Once it's merged, run `/graft:update` again to create `v1`, make it the default branch and offer it to colleagues. A team copy that has a `next` makes `v1` from that instead, without this pull request.

If `main` changes after that, you're offered those changes when you next upgrade from `main`, or move from `next` to `v1`. The ones you pick are pushed to your own copy, or go into a team copy by pull request.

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
| `orchestrate.finishedPlan` | leave | Leaves finished plans, roadmap folders and screenshots where they are |

In your own copy, you're asked which of the old behaviours to keep as mods. A team copy's upgrade doesn't ask; each person chooses for their own.

## Before you start

When `origin` and `upstream` are the same repo, stop: that repo's versions are its own branches, and `git -C <target> switch --no-overwrite-ignore --no-guess <to> || git -C <target> switch --no-overwrite-ignore --track origin/<to>` moves the clone to one.

```bash
git -C <target> fetch --prune origin
git -C <target> fetch --prune upstream
```

### Look for an interrupted upgrade

`graft.pending`, in the clone's own git config, says what is unfinished.

```bash
git -C <target> config --local --get graft.pending
git -C <target> config --local --get graft.switching
git -C <target> branch --show-current
git -C <target> status --short --untracked-files=all
```

When the second prints `true`, finish `### Change branch` after its switch, or on `main` only unset `graft.switching`, then read the status again.

When the first prints nothing or a line starting `waiting`, go to `### Check main`. When it prints anything else but `upgrade main <to>`, stop and tell the user to run `/graft:update`, which finishes that first.

With changed files on a branch other than `next`, `v1`, or one starting `graft/upgrade-v1` or `graft/main-into-`, stop and ask the user to commit or stash them. With changed files on one of those, list every one and ask:

- **Discard these files and carry on**: run the first block of `### Stop`. This also answers the **Continue** question in `### Pick up earlier work`.
- **Leave them**: stop here, changing nothing, and say how to carry on, as `### Stop` does.

Then go to `main`.

```bash
git -C <target> switch --no-overwrite-ignore --no-guess main || git -C <target> switch --no-overwrite-ignore --track origin/main
```

### Change branch

Use this for each switch here to a branch other than `main`. A file that only `main`'s `.gitignore` covers shows as untracked on the new branch. Nothing else is untracked at this point, so exclude each one in the clone before writing anything.

```bash
git -C <target> config --local graft.switching true
```

Switch, then exclude the files. This prints each one, for Report.

```bash
git -C <target> ls-files --others --exclude-standard -z | perl -0ne 'chomp; s/([\\*?\[ ])/\\$1/g; s/[\r\n]/?/g; print "\n" if $. == 1; print "/$_\n"' | tee -a "$(git -C <target> rev-parse --path-format=absolute --git-path info/exclude)"
git -C <target> config --local --unset graft.switching
```

### Check main

```bash
git -C <target> status --short --branch
```

This prints only `## main...origin/main`. If it prints more, work with the user until `main` is clean and level with `origin/main`: pull with `git -C <target> merge --ff-only --no-overwrite-ignore refs/remotes/origin/main`, push a personal clone's own commits with `git -C <target> push origin refs/heads/main`, and raise an interstock's as a PR.

For an interstock, also:

- Point `gh` at `origin`: run `(cd <target> && gh repo set-default <origin-repo>)`, asking first when `(cd <target> && gh repo set-default --view)` names another repo. When `printenv GH_REPO` names another repo, prefix every `gh` command with `env -u GH_REPO`.
- Check that merge commits are allowed with `gh repo view <origin-repo> --json mergeCommitAllowed`. When it is `false`, ask the user to enable them, then check again; stop if they decline.

### Pick up earlier work

Mark the upgrade as unfinished. From here, each stop follows `### Stop`.

```bash
git -C <target> config --local graft.pending "upgrade main <to>"
```

A branch holds an upgrade when this prints a commit. The last one listed is its start commit. The first is `<recorded>`, whose message has the choices and the commit on `main` they cover.

```bash
git -C <target> log --topo-order --format='%H %s' --grep='^Graft-ported-main: ' <branch> --not --remotes=upstream
```

Take the first that applies. With none, go to `## Upgrade`.

**`origin`'s `<to>` holds an upgrade.** Another machine upgraded, or the user went back. Follow `### Switch to a branch` with `<to>`, then `### Newer changes on main`. Then follow `### Make v1 the default` or, for an interstock on `next`, clear the mark. Go to `## Report`.

**`origin` has a `<to>` or `<other>` with commits of its own that doesn't hold an upgrade.** When this prints any, show them, stop, and ask the user to rename the branch on `origin`.

```bash
git -C <target> log --oneline refs/remotes/origin/<branch> --not --remotes=upstream
```

**`<other>` holds an upgrade, on `origin` or else in this clone.** Skip this for a personal clone whose own `<to>` holds one. Ask a personal clone's user **Go on from `<other>`** (recommended) or **Start again from `main`**, which skips this. For an interstock, say that `<to>` is made from `<other>`, and don't ask.

1. When `<target>` isn't `~/.my-graft` and `git -C ~/.my-graft branch --show-current` prints `main`, stop: that Graft can't resume the switch. Tell the user to move their own copy first, by running `/graft:update next` outside this clone, or plain `/graft:update` when `<other>` is `v1`, then to run this again.
2. When `origin`'s `<other>` doesn't hold an upgrade, this clone's was never published. Reading `<to>` and `<work>` as `<other>`, follow `### Newer changes on main` and `## Publish`. Leave the mark as it is, and come back here in place of `## Report`.
3. Follow `### Switch to a branch` with `<other>`. The mark stays until the switch writes its own.
4. Read `git -C <target> show upstream/<to>:skills/update/SKILL.md` and follow its `## Switch version`, with `<version>` as `<other>` and `<wanted>` as `<to>`. Read the files and sections it names from `upstream/<to>` too, and run its scripts from `<target>/skills`. When it stops before it marks the switch, say why and follow `### Stop`.
5. Go to `## Report`.

**An interstock's `origin` has `v1-staging` but no `v1`, and `<to>` is `next`.** Say that the upgrade to `v1` has to finish first, by running plain `/graft:update`, and stop.

**An interstock's `origin` has `v1-staging`, and `<to>` is `v1`.** List the PRs into it.

```bash
gh pr list -R <origin-repo> --base v1-staging --state all --limit 100 --json number,url,state,headRefName,headRefOid
```

- One is open: name it, say it needs merging with a merge commit, and stop.
- `git -C <target> merge-base --is-ancestor <headRefOid> refs/remotes/origin/v1-staging` succeeds for a merged PR from `<work>`: go to `### Finish an interstock`.
- Otherwise, including after a squash or rebase merge, the upgrade still needs its PR. When neither this clone nor `origin` has `<work>`, restore it from its newest PR with `git -C <target> fetch origin refs/pull/<number>/head:refs/heads/<work>`; with no such PR, go to `## Upgrade`. When only `origin` has it, run `git -C <target> branch --track <work> origin/<work>`. Then take **This clone has `<work>`**, choosing **Continue** without asking.

**This clone has `<work>`.** It was never published. When it holds an upgrade, say what `<recorded>` chose and which mods are done, and ask:

- **Continue**: follow `### Newer changes on main`, then go to `## Publish`.
- **Start again**: keep the old work under another name with `git -C <target> branch -m <work> <work>-old`, adding `-2`, `-3` and so on while the name is taken, then go to `## Upgrade`.

When it doesn't, but `git -C <target> log --oneline refs/heads/<work> --not --remotes=upstream` prints commits, rename it the same way and tell the user. Then go to `## Upgrade`.

### Newer changes on main

This finishes the mods already picked for a branch, then offers what changed on `main` since. When `origin` has no `main`, skip this section.

The update skill also sends a clone on `next` here. Then `<to>` is `next`, and a stop goes back to that skill in place of `### Stop`.

```bash
git -C <target> fetch --prune origin
git -C <target> fetch --prune upstream
```

`<base>` is `<work>` while the upgrade is unpublished. Otherwise it is `v1-staging` when `### Finish an interstock` sent you here, else `<to>`. `<tip>` is where you read what `<base>` has.

- For a personal clone or an unpublished upgrade, switch to `<base>` by `### Change branch`. `<tip>` is `HEAD`.
- For a published interstock, the changes go in by PR. List the PRs and this clone's unmerged branches for them.
  ```bash
  gh pr list -R <origin-repo> --base <base> --state all --limit 100 --json url,state,headRefName
  git -C <target> branch --list 'graft/main-into-<base>*' --no-merged refs/remotes/origin/<base>
  ```
  - A PR from `graft/main-into-<base>`, or its `-2`, `-3` forms, is open: name it, and say it needs merging with a merge commit. Stop when `<base>` is `v1-staging`; otherwise skip the rest of this section.
  - A listed branch of that name has no PR: switch to it by `### Change branch`. `<tip>` is `HEAD`.
  - Otherwise, `<tip>` is `refs/remotes/origin/<base>`.

When `<tip>` is `HEAD`, follow `### Rebuild` and `### Review` for the mods already picked.

Read `<old>`, the commit on `main` that `<tip>` covers. When this prints nothing, skip the rest of this section.

```bash
git -C <target> log -1 --topo-order --format=%B --grep='^Graft-ported-main: ' <tip> --not --remotes=upstream | sed -n 's/^Graft-ported-main: //p' | tail -n 1
```

With `<sha>` and `<fork>` as `### List` reads them now, and `<old-fork>` read from `<old>` the same way, compare the clone's own changes, then the registry at `<old>` and at `<sha>`. The commits only say which change is whose.

```bash
diff <(git -C <target> diff -U0 <old-fork> <old> | grep '^[-+]') <(git -C <target> diff -U0 <fork> <sha> | grep '^[-+]')
git -C <target> log --no-merges --format='%h %s' <old>..<sha> --not <upstream-main>
```

List the branch's own commits, and the commits only this clone's `main` holds, if it has one. Report those, and don't bring them over.

```bash
git -C <target> log --no-merges --topo-order --format='%h %s%n%b' <tip> --not --remotes=upstream
git -C <target> log --oneline refs/heads/main --not refs/remotes/origin/main
```

Follow `### List` and `### Choose` for:

- Each item whose code or row changed.
- Each item that is gone from `main` and that `<tip>` still has, named `Remove <Change>`, with taking out its code and row as the intent.
- Each `Failed: <Change>` with no later `<Change>` commit or `Leave: <Change>` line.

Compare `graft-settings.json` at `<old>`, at `refs/remotes/origin/main` and at `<tip>`. Bring over each value changed only on `main`, and ask when both sides changed one. When a mod left behind before is picked now, its settings' values on `main` come over too. For a personal clone, a changed setting in `## Settings`'s table comes over without asking, because that section asks about it. One that is gone from `main` comes over too, as a removal, even when `<tip>` no longer has it.

When there is a change to bring or a new choice to record:

1. When `<tip>` isn't `HEAD`, create a branch by `### Change branch`, adding `-2`, `-3` and so on while the name is taken here, on `origin` or as the head of any PR (`gh pr list -R <origin-repo> --head <name> --state all`).
   ```bash
   git -C <target> switch --no-overwrite-ignore --no-track -c graft/main-into-<base> refs/remotes/origin/<base>
   ```
2. Edit `graft-settings.json`, then commit as `### Start` does, with the subject `Bring newer changes from main`.
3. Follow `### Rebuild` and `### Review`.

For a personal clone, follow `## Settings`. Then, unless the upgrade is unpublished, publish: a personal clone runs `git -C <target> push origin refs/heads/<base>`, and an interstock on a `graft/main-into-<base>` branch follows `### Raise a PR` into `<base>`.

### Switch to a branch

The caller names the `<branch>`. When `git -C <target> rev-parse --verify --quiet refs/heads/<branch>` succeeds, check this clone's own for commits `origin` lacks.

- Personal clone: when this prints any, show them and ask **Publish them** or **Keep them apart**.
  ```bash
  git -C <target> log --oneline refs/heads/<branch> --not refs/remotes/origin/<branch> refs/heads/main --remotes=upstream
  ```
- Interstock: when this exits 1, keep them apart, and tell the user.
  ```bash
  git -C <target> merge-base --is-ancestor refs/heads/<branch> refs/remotes/origin/<branch>
  ```

To keep them apart, rename the branch with `git -C <target> branch -m <branch> <branch>-old`, adding `-2`, `-3` and so on while the name is taken. Then run these as the switch of `### Change branch`. When the second fails because the branches have diverged, merge `origin/<branch>`.

```bash
git -C <target> switch --no-overwrite-ignore --no-guess <branch> || git -C <target> switch --no-overwrite-ignore --track origin/<branch>
git -C <target> merge --ff-only --no-overwrite-ignore refs/remotes/origin/<branch>
```

Go on only when the clone holds what `origin` has. When this fails, stop.

```bash
git -C <target> merge-base --is-ancestor refs/remotes/origin/<branch> HEAD
```

## Upgrade

`main` also holds everything on `upstream/main`. Skip this check when `upstream` has no `main`.

```bash
git -C <target> merge-base --is-ancestor refs/remotes/upstream/main refs/remotes/origin/main
```

When it exits 1, clear the mark, then stop and tell the user to run `/graft:update` first or, for an interstock whose update PR is open, to merge that PR first.

Follow `### List` to `### Review`, then `## Settings` and `## Publish`.

### List

Read `<sha>`, the commit on `main` to bring from, and `<fork>`, where it left upstream. `### Rebuild` and `### Review` read `<recorded>` again from the branch they run on, `<sha>` from its `Graft-ported-main:` line, and `<fork>` from that.

```bash
git -C <target> rev-parse refs/remotes/origin/main
git -C <target> merge-base <upstream-main> <sha>
```

A clone without a registry has no rows, and the first command below fails. A mod's code is what `<sha>` holds, because update changes mods inside merge commits. The commits only help to tell which hunk belongs to which mod.

```bash
git -C <target> show <sha>:<registry>
git -C <target> log --no-merges --format='%h %s' <sha> --not <upstream-main>
git -C <target> diff <fork> <sha>
```

List what can come over:

- Each registry row, with its part of the diff. Match by content as well as by commit subject.
- Each change in the diff that no row explains, with a short imperative Change name and an intent agreed with the user. Name the commit it came from.

Leave out changes only to `graft-settings.json` and, for an interstock, what step 3 of `interstock.md` and the registry's creation explain.

Compare each item with `upstream/<to>`. Mark one that the new version already covers, and say when one changes something v1 removed.

### Choose

With nothing listed, skip this section.

Ask which items to bring, recommending against the covered ones. Use multi-select questions of two to four options each, in one call, and say that **Other** with `none` brings none of them. For a single item, ask **Bring it** or **Leave it**. With more than 16, show a numbered list and ask **Bring all** or **Bring none**, with the numbers to bring as **Other**.

Then name each hunk of the diff that no picked, left or covered item accounts for, and ask about it.

### Start

For an interstock going to `v1`, add `-2`, `-3` and so on to `<work>` while `origin` has the name. Create `<work>` from the new version, by `### Change branch`. A `<work>` that is still here holds no commits of its own.

```bash
git -C <target> switch --no-overwrite-ignore --no-track -C <work> refs/remotes/upstream/<to>
```

When `git -C <target> diff --quiet <fork> <sha> -- graft-settings.json` exits 1 and `<sha>` has that file, carry it over.

```bash
git -C <target> restore --source=<sha> --staged --worktree -- graft-settings.json
```

When `upstream/<to>` has one too, keep its values and apply only those the clone's `main` changed since `<fork>`. Remove the values of settings that a mod left behind added.

For an interstock, also:

- Write `INTERSTOCK-MODS.md` with the intro and table header it has at `<sha>`, and no rows. When the intro names another repo, name `<origin-repo>` in its place.
- Make each property in step 3 of `<target>/interstock.md` true, reading `<dir>` as `<target>`, `<owner>/<repo>` as `<origin-repo>`, `<version>` as `<to>`, and `HEAD` as `<sha>`. Keep the public or private form of the install command that `git -C <target> show <sha>:README.md` has under `## Install`. Record each fix.

Commit all of it, with one `Port:` line for each item to bring and one `Leave:` line for each other item, using its exact Change name. Under the `Port:` line of an item with no registry row, put its agreed intent on one indented line.

```bash
git -C <target> add -A
git -C <target> commit --allow-empty -F - <<'EOF'
Start from Graft <to>

Port: <Change>
Leave: <Change>

Graft-ported-main: <sha>
EOF
```

### Rebuild

The mods to build are the `Port:` lines in `<recorded>` with no later commit whose subject is `<Change>`, `Failed: <Change>` or `Leave: <Change>`.

```bash
git -C <target> show -s --format=%B <recorded>
git -C <target> log --no-merges --format=%s <recorded>..HEAD --not --remotes=upstream
```

Build them one at a time, each from a clean tree. Read `<target>/skills/modify/SKILL.md` and follow its `## Implement` without the review, `## Record`, `## Validate`, and `## Commit and push` up to and including its commit, with `<work>`, or the branch the clone is on, as `<version>`. The approved plan is the mod's registry row at `<sha>`, or the intent under its `Port:` line. For `Remove <Change>`, Record deletes the row of `<Change>` and adds none. The reference is its part of `git -C <target> diff <fork> <sha>`. Include `<target>/AGENTS.md`'s rules, those for merging too, and what modify's `## Settle` says about `site/` in each brief.

v1 moved some text, so carry a mod to it to where the text is now:

- The clone rules in `skills/common.md` are in `skills/common-clone.md`, its screenshot rules in `skills/common-screenshots.md`, and its settings table in `skills/settings-catalog.md`.
- The roadmap and workspace rules in `skills/orchestrate/SKILL.md` are in `skills/orchestrate/roadmap.md` and `skills/orchestrate/workspace.md`.

Ask when the mod's intent no longer fits the new version. When the user drops it, record that in an empty commit with the subject `Leave: <Change>`.

When a mod fails, list the changed files, and ask before discarding any that its worker didn't change. Clear them with the first block of `### Stop`, record the failure, and go on to the next.

```bash
git -C <target> commit --allow-empty -F - <<'EOF'
Failed: <Change>
EOF
```

### Review

`<from>` is the newest `Review the rebuilt mods` commit after `<recorded>`, or `<recorded>` when there is none.

```bash
git -C <target> log -1 --format=%H --grep='^Review the rebuilt mods$' <recorded>..HEAD --not --remotes=upstream
```

When this run has rebuilt a mod since `<from>`, or `<from>` is `<recorded>` and has a mod from `### Rebuild` after it, run `graft:reviewer` and `graft:adversarial-reviewer` in parallel, on the `common.reviewerModel` setting, else Opus. The target is `git -C <target> diff <from>..HEAD`, with `<target>` as an absolute path. The intent is each mod's registry row, its code in `git -C <target> diff <fork> <sha>`, the user's choices and, for an interstock, step 3 of `interstock.md`. Unless `gh variable get GRAFT_SIMULATOR -R <origin-repo>` prints `publish` for an interstock (a publishing interstock), say that `site/`, `npm run test:site` and type errors confined to `site/` are out of scope.

Weigh the findings and send fixes to a `graft:worker`, which leaves them uncommitted. Ask before a fix that changes a mod's behaviour or reverses a decision.

Then validate, whether or not a review ran.

```bash
claude plugin validate --strict <target>
```

For a publishing interstock, also check the simulator, and ask whether to fix a failure now or go on.

```bash
(cd <target> && npm ci && npm run test:site)
```

When a review ran, commit its fixes, even when there are none. Without one, commit any fix as `Fix what validation found`.

```bash
git -C <target> add -A
git -C <target> commit --allow-empty -m "Review the rebuilt mods"
```

### Stop

With changed files, list every one with `git -C <target> status --short --untracked-files=all` and ask whether to discard them. On a no, leave the clone as it is, and say that `/graft:update` carries on from there.

```bash
git -C <target> reset --hard
git -C <target> clean -fd
```

With a clean tree, go back to `main` and clear the mark with the last command. `<work>` stays, and the next upgrade picks it up.

```bash
git -C <target> switch --no-overwrite-ignore --no-guess main || git -C <target> switch --no-overwrite-ignore --track origin/main
git -C <target> config --local --unset graft.pending
```

## Settings

Skip this section for an interstock.

Find the last commit that settled these settings.

```bash
git -C <target> log -1 --format=%H --grep='^Settle the settings v1 removed$' HEAD --not --remotes=upstream
```

With none, every setting below is unanswered. Otherwise, a setting is unanswered only in these places, each the top level or a path key:

- Where `<target>/graft-settings.json` has a value that `git -C <target> show <settled>:graft-settings.json` doesn't have there. No such file there means it has none.
- Where the value in effect on `main` differs between the newest `Graft-ported-main:` commits that `<settled>` and `HEAD` have, read as `<old>` is in `### Newer changes on main`. That is the path key's value, else a broader key's, else the top level's, else the default. Compare every path key that either commit has.

Ask only about unanswered places, with the value in effect there, and skip this section when there are none to ask about.

Find the values in `<target>/graft-settings.json`. `pr.mode` is written `{ "pr": { "mode": "<value>" } }`, at the top level or under a path key that limits it to a repo or folder. A setting with no top-level value has its default.

<!-- oxfmt-ignore -->
| Setting | Default | Ask when it is | The mod that keeps it |
| --- | --- | --- | --- |
| `pr.mode` | `manual` | `manual` | Only `/graft:yolo` and a roadmap's children get PRs without being asked. `/graft:orchestrate` and `/graft:execute` otherwise raise one only when the plan or the user asks. Except in `/graft:yolo` and a roadmap's children, PRs, including one from a direct `/graft:pr`, get screenshots only when the user asks. |
| `orchestrate.agentDoesManualChecks` | `false` | `false` | The agent doesn't run a plan's Manual checks, except in `/graft:yolo`. It runs only Automated checks and lists every Manual check in Report. |
| `orchestrate.manualChecks` | `ask` | `ask` | When a plan has Manual checks left for the user, `/graft:orchestrate` asks at the start whether to pause after each milestone that has them or list them in Report. `/graft:yolo` lists them. |
| | | `pause` | After each milestone with Manual checks left for the user, pause until they report the result. `/graft:yolo` lists those checks in Report. |
| `diff.fileList` | `flat` | `flat` | New `/graft:diff` pages start with the flat file list. |
| `plan.manualChecksQuestion` | `orchestrate` | `finish` | `/graft:plan` asks that question at the end of planning, in place of `/graft:orchestrate`, and records the answer in the plan. |
| `orchestrate.finishedPlan` | leave | any value | The prompt under **Delete finished plans** or **Back up finished plans** in `<target>/docs/customise.md`. |

Skip a setting when a mod in `MODS.md` or `INTERSTOCK-MODS.md` already gives its behaviour. When a path key's value differs from the top-level one, one option covers both, and the mod names the paths it applies to.

First, take each mod an earlier run of this section made that contradicts an unanswered place. Say what the mod does and what the setting now says there, and ask **Change the mod** or **Keep the mod**. To change it, revise it to give the new value's behaviour in those places and what it gives now everywhere else. When that leaves only v1's behaviour, remove the mod as `### Rebuild` does `Remove <Change>`, with that as the commit subject. Change the `plan.manualChecksQuestion` mod too, so that it applies only where `orchestrate.manualChecks` is still kept as `ask`. Don't ask about those places again below.

Then ask in this order:

1. The first four settings, in one multi-select question of which old behaviours to keep. Each option says what the old behaviour is and where it is set: the file and path key, or that it was the default. Say that **Other** with `none` keeps none of them. For a single one, ask **Keep it as a mod** or **Use v1's behaviour**.
2. `plan.manualChecksQuestion`, only when the user kept `orchestrate.manualChecks` as `ask`.
3. What to do with finished plans: **Back up in my home folder**, recommended when `orchestrate.finishedPlan` is `archive`; **Back up in the repo**; **Delete them**, recommended when it is `delete`; or **Skip**, recommended when it is unset.

For each one to keep, read `<target>/skills/modify/SKILL.md` and follow its sections `## Implement`, `## Record`, `## Validate` and `## Commit and push`, up to and including its commit, with the table's text as the approved plan and the branch the clone is on as `<version>`. When a mod fails, clear its changes as `### Rebuild` does, and leave its setting where it is.

After the last mod, edit `<target>/graft-settings.json` once: remove each setting whose mod is committed, removed or kept, or for which the user chose v1's behaviour, with each object that leaves empty. Leave a value you didn't ask about, which matches v1 and does nothing there. Then commit the answers, with one line for each setting saying whether it was kept, changed, dropped or left, and why.

```bash
git -C <target> add -A
git -C <target> commit --allow-empty -F - <<'EOF'
Settle the settings v1 removed

<answers>
EOF
```

In the repo the user is working in, look for these settings in `.claude/graft-settings.json` and `.claude/graft-settings.local.json`. Name each file and setting in Report, and edit them only when the user asks.

## Publish

`git -C <target> status --short` prints nothing. If it prints something, settle it with the user first.

For a personal clone, or an interstock going to `next`, push `<to>`. When `origin` already has one that `HEAD` doesn't contain, merge it first with `git -C <target> merge --no-edit refs/remotes/origin/<to>`. It holds only upstream's commits: resolve conflicts so they land and each mod's intent still holds.

```bash
git -C <target> push --set-upstream origin refs/heads/<to>
```

For the personal clone, then follow `### Make v1 the default`. For the interstock, clear the mark and leave its default branch as it is. Then go to `## Report`.

For an interstock going to `v1`, create `v1-staging` on `origin` unless `origin` has it, follow `### Raise a PR` into it, then go to `## Report`.

```bash
git -C <target> push origin refs/remotes/upstream/v1:refs/heads/v1-staging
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
> Merge this PR with a merge commit. Squash or rebase merging drops the commits `/graft:update` reads to see which mods came over.
```

- Require as listed items each mod brought, with what changed from its form on `main`, each mod left behind or failed, each interstock fix, and each review finding acted on. For the PR into `v1-staging`, also what v1 changes.
- When the user went on past an `npm run test:site` failure, require a note that it fails and that deploys fail until it passes.
- When no review ran, the Graft line is `_Graft: validated, not AI-reviewed._`.

Say that the PR needs merging with a merge commit. Then leave the PR's branch, even when the PR wasn't raised:

- Into `v1-staging`: go back to `main` and clear the mark as `### Stop` says, say that `/graft:update` finishes the upgrade after the merge, and go to `## Report`.
- Into any other branch: switch to `<base>` and carry on.

### Finish an interstock

Follow `### Newer changes on main` with `v1-staging` as `<base>`. Then create `v1` from `v1-staging`.

```bash
git -C <target> push origin refs/remotes/origin/v1-staging:refs/heads/v1
git -C <target> fetch origin
```

Then follow `### Switch to a branch` with `v1`, and `### Make v1 the default`. Go to `## Report`.

### Make v1 the default

For a personal clone moving to `next`, this makes `next` the default.

```bash
gh repo view <origin-repo> --json defaultBranchRef --jq .defaultBranchRef.name
```

When it isn't `<to>`, change it.

```bash
gh repo edit <origin-repo> --default-branch <to>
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

When all of this is done, clear the mark with the first command. When a step has to wait, such as for a repo admin, say what is left and who does it, and run the second: the next `/graft:update` tries it again, and nothing else is held up. `<came-from>` is `main`, or `next` when the update skill's switch sent you here.

```bash
git -C <target> config --local --unset graft.pending
git -C <target> config --local graft.pending "waiting <came-from> <to>"
```

## Undo

Follow this section when the user asks to go back. `<to>` is the branch the clone is on, `next` or `v1`. It stays, here and on `origin`, and a later upgrade brings newer changes on `main` into it.

Start with a clean tree. When the second command fails, say there is no earlier version to go back to, and stop.

```bash
git -C <target> fetch --prune origin
git -C <target> rev-parse --verify --quiet refs/remotes/origin/main
```

When the first command prints `<to>`, restore the default branch. Do this before the switch, so that a retry still finds the clone on `<to>`.

```bash
gh repo view <origin-repo> --json defaultBranchRef --jq .defaultBranchRef.name
gh repo edit <origin-repo> --default-branch main
```

Switch back, then clear `graft.pending` when it is set.

```bash
git -C <target> switch --no-overwrite-ignore --no-guess main || git -C <target> switch --no-overwrite-ignore --track origin/main
```

Say that mods and settings changed on `<to>` stay there. For an interstock, also say that each colleague who moved to `<to>` stays on it until they undo the upgrade in their own copy. When the target is `~/.my-graft`, ask the user to run `/reload-plugins`.

## Report

Read the mods from the `Port:`, `Leave:` and `Failed:` lines in the branch's commits.

- That the clone is on `<to>`, or the PR's URL and what is left to do.
- What changed in the user's setup: the branch, the default branch, and each part of `## What changes` that applies.
- Each mod brought, and how it differs from its form on `main`.
- Each mod left behind, and that it is still on `main`. Each mod that failed and why, and that it is offered again with newer changes on `main`.
- Each file excluded by `### Change branch`, and that it stays on this machine.
- Commits on this clone's `main` that `origin` doesn't have.
- Each review finding acted on, and each interstock fix.
- Each removed setting: kept as a mod, dropped, or left in the file and why. For an interstock, each one its `graft-settings.json` still sets.
- What was chosen for finished plans.
- Each file in the current repo that still sets a removed setting.
- That the user can ask to undo the upgrade and go back to `main`.
- When the target is `~/.my-graft`, ask the user to run `/reload-plugins`.
