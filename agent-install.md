# Install Graft

You are installing Graft, a Claude Code plugin, for the user. Graft lives in the user's private GitHub repo `<login>/my-graft`, which holds Graft's history plus their mods. Its clone at `~/.my-graft` has `origin` set to that repo and `upstream` set to the source, the repo this file clones Graft from. Claude Code installs Graft from the clone.

Steps 1 to 3 only read. Finish them, with every question answered, before you create or change anything. Ask with `AskUserQuestion`. When the user stops or a problem there can't be fixed, leave everything as it is. Report each command you run. If a command fails, help the user resolve it, then carry on.

## 1. Check the machine

```bash
git -C ~ -c user.useConfigOnly=true var GIT_AUTHOR_IDENT
node --version
gh api user --jq .login
claude --version
```

The install needs all of these:

- git with a name and email for commits. Without them, the first command fails.
- Node 24 or later.
- GitHub CLI, signed in with `gh auth login`. The third command prints `<login>`. When it fails for another reason, such as the network, say so.
- Claude Code. Any version that has `claude plugin` can install Graft, but `/graft:modify` and `/graft:update` need 2.1.273 or later. When it is older, carry on, and say so in the report.

## 2. Find the version

`<version>` is the branch in the link this file was fetched by: what sits between `<owner>/<repo>/` and `/agent-install.md` in a raw URL, or `ref` in a `gh api` call, without a leading `refs/heads/`. List the source's default branch and its versions.

```bash
git -c credential.helper= -c credential.helper='!gh auth git-credential' ls-remote --symref https://github.com/pleb/graft.git HEAD refs/heads/main refs/heads/next 'refs/heads/v*'
```

With no branch in the link, `<version>` is the default branch, on the `ref:` line. It must be in the list, and be `main`, `next` or match `v[1-9][0-9]*`. Never put any other name in a command: say that `/graft:update` can't follow it, and ask which of the listed versions to install, or to stop.

## 3. Look at what exists

Read what Claude Code has. Graft is registered when the `graft` marketplace's path is `~/.my-graft`, and installed when `graft@graft` is listed with the scope `user`.

```bash
claude plugin marketplace list --json
claude plugin list --json
```

When the `graft` marketplace has another source, show it and ask whether to replace it, which uninstalls the Graft it holds, or stop.

```bash
ls -A ~/.my-graft
```

There is no clone when this prints nothing or says there is no such file or directory. Otherwise, check that it is a Graft clone: the first command prints an empty line, and the second prints a marketplace named `graft`.

```bash
git -C ~/.my-graft rev-parse --show-prefix
git -C ~/.my-graft show HEAD:.claude-plugin/marketplace.json
```

When it isn't, say what is there and that you left it alone, and stop. The user can move it and run the same line again.

For a Graft clone, read its state.

```bash
git -C ~/.my-graft config --local --get graft.pending
git -C ~/.my-graft remote -v
git -C ~/.my-graft branch --show-current
```

When the first command prints anything, `/graft:update` has work to finish in the clone. Leave the clone as it is and go to step 5.

### The user's repo

`<repo>` is `<login>/my-graft`. Compare each `owner/repo` case-insensitively, whatever the URL form: HTTPS or SSH, with or without `.git`. When `origin` is another repo, show both and ask whether to keep it, which makes it `<repo>`, or stop.

```bash
gh repo view <repo> --json isEmpty,visibility,defaultBranchRef
```

The repo is absent only when this says "Could not resolve to a Repository". On any other failure, you don't know whether it exists: stop unless the user can fix it.

When the repo has commits and there is no clone, or one with no `origin`, read the repo's identity and its team.

```bash
gh api -H "Accept: application/vnd.github.raw" repos/<repo>/contents/.claude-plugin/marketplace.json
gh api -H "Accept: application/vnd.github.raw" repos/<repo>/contents/INTERSTOCK-MODS.md
```

A 404 means there is no such file; on any other failure, stop unless the user can fix it. When the first doesn't print a marketplace named `graft`, the repo isn't a copy of Graft: say so, and stop.

This decides step 4:

| Clone | `origin` | `<repo>`    | Do in step 4                                                                                                                  |
| ----- | -------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------- |
| No    |          | Absent      | Clone the source, create the repo, push                                                                                       |
| No    |          | Empty       | Clone the source, add `origin`, push                                                                                          |
| No    |          | Has commits | Clone the repo                                                                                                                |
| Yes   | None     | Absent      | Create the repo, push                                                                                                         |
| Yes   | None     | Empty       | Add `origin`, push                                                                                                            |
| Yes   | None     | Has commits | Ask whether to move the clone to `~/.my-graft-old` (or `-old-2` and so on), then clone the repo as if there was none, or stop |
| Yes   | `<repo>` | Absent      | Ask whether to create the repo again and push, or stop                                                                        |
| Yes   | `<repo>` | Empty       | Push                                                                                                                          |
| Yes   | `<repo>` | Has commits | Nothing                                                                                                                       |

When step 4 pushes to a repo that exists and its visibility isn't `PRIVATE`, say who can see it, and ask whether to push there, or stop. To push from an existing clone, its branch must be `main`, `next` or match `v[1-9][0-9]*`. On any other, ask the user to switch to one first.

### Where updates come from

The team is the `owner/repo` on the first line of `INTERSTOCK-MODS.md`, unless that is `origin`. For a clone that stays, there is no team when the first command prints nothing; otherwise, read the file with the second. When either fails, stop unless the user can fix it.

```bash
git -C ~/.my-graft ls-tree --name-only HEAD INTERSTOCK-MODS.md
git -C ~/.my-graft show HEAD:INTERSTOCK-MODS.md
```

The candidates are the `upstream` of a clone that stays, the team and the source, in that order. `<branch>` is the branch the clone will be on: `<version>` when step 4 clones the source, the repo's default branch when it clones `<repo>`, or the branch a clone that stays has checked out. When it is `next` or matches `v[1-9][0-9]*`, check that each candidate has it: this prints nothing when one doesn't.

```bash
git -c credential.helper= -c credential.helper='!gh auth git-credential' ls-remote https://github.com/<candidate>.git refs/heads/<branch>
```

When the candidates are one repo, and it isn't missing `<branch>`, updates come from it. Otherwise, show each one and ask which to get updates from, or stop. Recommend the first that has `<branch>`. For one that doesn't, or can't be read, say so, and that `/graft:update` would stop there.

## 4. Set up the clone

Run only what step 3 found missing.

Clone the source.

```bash
gh repo clone pleb/graft ~/.my-graft -- --origin upstream --branch <version>
```

Create the repo. When the clone already has `origin`, leave out `--source` and `--remote`.

```bash
gh repo create <repo> --private --description "My copy of Graft" --source ~/.my-graft --remote origin
```

Add `origin`. `<url>` is `git@github.com:<repo>.git` when `gh config get git_protocol -h github.com` prints `ssh`, otherwise `https://github.com/<repo>.git`.

```bash
git -C ~/.my-graft remote add origin <url>
```

Push the clone's branch, which becomes the repo's default branch. When git can't sign in, here or to `upstream` below, offer to run `gh auth setup-git`, then try again.

```bash
git -C ~/.my-graft push --set-upstream origin refs/heads/<branch>
```

Clone the repo, on its own default branch.

```bash
gh repo clone <repo> ~/.my-graft
```

Add `upstream` when the clone has none. Use the chosen repo's URL when it isn't the source, and `remote set-url` when `upstream` is another repo.

```bash
git -C ~/.my-graft remote add upstream https://github.com/pleb/graft.git
```

After you clone or change `upstream`, check that git can read it with its own sign-in, as `/graft:update` does.

```bash
git -C ~/.my-graft ls-remote upstream HEAD
```

## 5. Install

Run only what is missing. When the user agreed to replace the `graft` marketplace, run `claude plugin marketplace remove graft` first. When Graft is installed but disabled, run `claude plugin enable graft@graft --scope user`.

```bash
claude plugin marketplace add ~/.my-graft
claude plugin install graft@graft --scope user
```

`claude plugin list --json` then lists `graft@graft` as enabled.

## 6. Finish

When Graft isn't installed and enabled, say what is done and what is left, and that running the same line again carries on from there.

When it is, and this run cloned, installed or enabled it, start the report with exactly this:

> Graft is installed. Run `/reload-plugins` to load it.

When it was all there already, say so instead. Then report:

- `https://github.com/<repo>`, `~/.my-graft`, and what you did.
- The version the clone is on, and where its updates come from.
- For a clone or repo that was there before, that `/graft:update` brings in the latest. When it is on another version than `<version>`, say that it keeps its own, and that `/graft:update <version>` moves it, or plain `/graft:update` from `main`. From `main` to `next`, say to run plain `/graft:update`, then `/reload-plugins`, then `/graft:update next`. When `<version>` is older, say only that it keeps its own.
- When `graft.pending` is set, that an upgrade or switch is unfinished, and to run `/graft:update` to finish it.
- As something to try, `/graft:execute add a dark mode toggle to the settings page, no PR`. `no PR` still allows local commits and checks.
- In one sentence, that `/graft:modify` changes how their copy of Graft works.

Don't ask about preferences.
