# Install Graft

You are installing Graft, a Claude Code plugin, for the user. Graft lives in the user's private GitHub repo `<login>/my-graft`, which holds Graft's history plus their mods. Its clone at `~/.my-graft` has `origin` set to that repo, and Claude Code installs Graft from the clone. Report each command you run. If a command fails, help the user resolve it, then carry on.

## 1. Find the login

Get the user's GitHub login.

```bash
gh api user --jq .login
```

This prints `<login>`. `<repo>` is `<login>/my-graft`.

## 2. Set up the clone

When `~/.my-graft` already exists, read its `upstream`, the repo it takes updates from.

```bash
git -C ~/.my-graft remote get-url upstream
```

When this says there is no such remote, add it.

```bash
git -C ~/.my-graft remote add upstream https://github.com/pleb/graft.git
```

When it prints a URL, compare its `owner/repo` with the one in this file's `remote add` command, case-insensitively and whatever the URL form (HTTPS or SSH, with or without `.git`). When they match, leave `upstream` as it is. When they differ, read whether an upgrade is unfinished.

```bash
git -C ~/.my-graft config --local --get graft.pending
```

When it prints anything, keep `upstream`, and tell the user to run `/graft:update` to finish the upgrade before changing where updates come from. Otherwise, read the clone's branch.

```bash
git -C ~/.my-graft branch --show-current
```

When it is `next` or matches `v[1-9][0-9]*`, check that the new source has it.

```bash
git ls-remote https://github.com/pleb/graft.git refs/heads/<branch>
```

Show both URLs and ask with `AskUserQuestion` whether to replace `upstream`. When the check printed nothing, say in the question that the new source doesn't have `<branch>`, so `/graft:update` would stop there. On no, keep it and carry on. On yes, replace it.

```bash
git -C ~/.my-graft remote set-url upstream https://github.com/pleb/graft.git
```

Then skip to 4, and ask the user to run `/graft:update` to merge the latest Graft.

When `~/.my-graft` doesn't exist, check whether the user already has a `my-graft` repo.

```bash
gh repo view <repo>
```

When it succeeds, clone the repo and add Graft as `upstream`. Leave the clone on the branch it comes with, the repo's default branch, which may be a version such as `v1`.

```bash
gh repo clone <repo> ~/.my-graft
git -C ~/.my-graft remote add upstream https://github.com/pleb/graft.git
```

When it reports the repo does not exist ("Could not resolve to a Repository"), clone Graft's `main` branch and push it to a new private repo, where it becomes the default branch.

```bash
gh repo clone pleb/graft ~/.my-graft -- --origin upstream --branch main
gh repo create <repo> --private --source ~/.my-graft --remote origin --description "My Graft, from pleb/graft"
git -C ~/.my-graft push --set-upstream origin main
```

## 3. Install

Register the clone as the `graft` marketplace and install Graft from it.

```bash
claude plugin marketplace add ~/.my-graft
claude plugin install graft@graft --scope user
```

## 4. Finish

Report `https://github.com/<repo>`, `~/.my-graft`, and the commands you ran. Ask the user to run `/reload-plugins` or restart Claude Code to load Graft.

Read the clone's branch, and list the versions its `upstream` has.

```bash
git -C ~/.my-graft branch --show-current
git -C ~/.my-graft ls-remote upstream 'refs/heads/v[1-9]*'
```

When the clone is on `main` and the list has a branch matching `v[1-9][0-9]*`, say a newer version of Graft is available and `/graft:update` offers it. When the clone or the repo was there before, add that the offer can take a second `/graft:update`, after the first one and `/reload-plugins`.
