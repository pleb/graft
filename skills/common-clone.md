# Shared clone rules

Skills follow the sections they name.

## Claude Code version

Check the Claude Code version.

```bash
claude --version
```

If it is below 2.1.273, stop and tell the user to update Claude Code first.

## Target clone

The target is the current directory's git top level when it is a Graft repo other than `~/.my-graft` (it has `skills/modify/SKILL.md` and `.claude-plugin/marketplace.json`); otherwise it is `~/.my-graft`. Tell the user the target before Sync.

```bash
git rev-parse --show-toplevel
```

## Mod registry

The registry records `<target>`'s mods. Compare `owner/repo` case-insensitively, whatever the URL form.

```bash
git -C <target> remote get-url origin
```

The first that applies is the registry:

- `<target>/INTERSTOCK-MODS.md` when `origin` is the `owner/repo` that file names.
- `<target>/MODS.md` when `<target>/INTERSTOCK-MODS.md` is absent or the `origin` repo is named `my-graft`.
- Otherwise, ask the user which.

Picking the registry edits nothing. When `INTERSTOCK-MODS.md` exists, read it as well as the registry; write only to the registry.

## Sync the clone

The clone is `<target>`, or `~/.my-graft` for a caller that does not follow `## Target clone`. Before anything else, read whether an upgrade or a switch of version is unfinished in it.

```bash
git -C <target> config --local --get graft.pending
```

- Nothing: carry on.
- `upgrade <from> <to>` or `switch <from> <to>`: `/graft:update` goes to its `## Finish a stopped upgrade`. Any other caller stops and tells the user to run `/graft:update`.
- `waiting <from> <to>`: a last step waits on someone. `/graft:update` follows its `## Finish a stopped upgrade`, then carries on. Any other caller carries on.

Read the branch it has checked out.

```bash
git -C <target> branch --show-current
```

`<version>` is that branch. It must be `next` or match `v[1-9][0-9]*`, or be `main` when `/graft:update` is the caller. On `main` with any other caller, stop and tell the user to run `/graft:update`; give no switch command. On any other branch, or none, list the version branches the clone and `origin` have, ignoring names that only resemble a version.

```bash
git -C <target> fetch origin
git -C <target> for-each-ref --format='%(refname)' refs/heads/next 'refs/heads/v[1-9]*' refs/remotes/origin/next 'refs/remotes/origin/v[1-9]*'
```

Then stop, and tell the user to switch to one of them and run the command again. The command is `git -C <target> switch <version>` for a branch under `refs/heads/`, and `git -C <target> switch --track origin/<version>` for one only under `refs/remotes/origin/`. When it lists none, say that neither the clone nor `origin` has a version branch.

Check that the clone has no changed or untracked files.

```bash
git -C <target> status --short --branch
```

It prints only the `## <version>...origin/<version>` line. If it prints more, work with the user until it prints that line alone, then carry on.

Bring in mods pushed to `origin` from the user's other machines.

```bash
git -C <target> pull --ff-only origin refs/heads/<version>
```

If the pull cannot fast-forward, help the user merge `origin/<version>`; never rebase. For any conflicts, read the registry to understand what each mod changes, and get a decision from the user on how to resolve them.

## Personal clone

`<origin-repo>` is the `owner/repo` of `<target>`'s `origin`. The target is a shared stock when `<origin-repo>` is `pleb/graft` or the `owner/repo` that `<target>/INTERSTOCK-MODS.md` names; otherwise it is a personal clone. Compare as `## Mod registry` does.

```bash
git -C <target> remote get-url origin
```

For a shared stock, point `gh` at `origin`. Read `GH_REPO`; exit 1 with no output means it is unset.

```bash
printenv GH_REPO
```

When it names another repo, ask whether to carry on with it unset for this run (prefix every `gh` command with `env -u GH_REPO`), or stop.

Read the gh default from `<target>`. It exits 0 either way; empty output means no default.

```bash
(cd <target> && gh repo set-default --view)
```

With no default, set it and note that for Report. When the default is another repo, ask before replacing it, and stop when the user declines.

```bash
(cd <target> && gh repo set-default <origin-repo>)
```

## Publish the change

The caller gives a branch name and PR guidance. A personal clone pushes to `<version>`; a shared stock gets a PR.

For a personal clone, push and stop.

```bash
git -C <target> push --set-upstream origin refs/heads/<version>
```

For a shared stock, with the commit on local `<version>`, pick the branch: the caller's name, with `-2`, `-3`, ... appended while the name is taken. A name is taken when it exists locally, on `origin`, or as the head of any PR.

```bash
git -C <target> branch --list <branch>
git -C <target> ls-remote --heads origin <branch>
gh pr list -R <origin-repo> --head <branch> --state all
```

Move the commit to the branch, put local `<version>` back at `origin/<version>`, and save `<version>` as the PR's base.

```bash
git -C <target> switch -c <branch>
git -C <target> branch -f <version> origin/<version>
git -C <target> config branch.<branch>.gh-merge-base <version>
```

Read `<target>/skills/pr/SKILL.md` and follow it with the caller's PR guidance as its arguments, attaching no screenshots, running each of its commands from `<target>` (`git -C <target>` or `(cd <target> && ...)`), reading `${CLAUDE_SKILL_DIR}` as `<target>/skills/pr`.

Then switch back to `<version>`, even when raising the PR fails or the user stops. The caller's Report gives the PR URL and says the change lands only once the PR is merged. When no PR was raised, it names the branch and says to raise it with `/graft:pr` from that branch.

```bash
git -C <target> switch <version>
```
