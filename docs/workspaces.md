# Work across repos

Use one plan for a change that spans several repos. Each repo keeps its own branches, commits and checks.

## Set up the folder

Open Claude Code in the folder that contains your repos, such as `products/` below. The folder must be outside any Git repo and can't be your home folder.

```text
products/
├── api/
└── web/
```

Paste this prompt into Claude Code once per folder.

```text
Claude, merge {"plan":{"outsideRepoPlans":"here"}} into .claude/graft-settings.json. Create it if missing.
```

This enables [work across repos](./settings.md#planoutsiderepoplans) in `products/`. Run the commands below from there.

## Try it across two repos

To plan and build in one session, describe the change across both repos.

```text
/graft:execute save each user's dark mode preference in the API and restore it in the web app when they sign in
```

Graft links the `api` and `web` pull requests so reviewers can see both sides of the change.

### Prefer to review the plan first?

Replace `/graft:execute` with `/graft:plan` in the example above. Graft saves the plan in `products/.claude/graft/plans/`. The **Repos** section lists the affected repos, and each milestone names the ones it changes.

To build a plan named `dark-mode.md`, run `/clear`, then use the name without `.md`.

```text
/graft:orchestrate dark-mode
```

You can also [start with research](./workflows.md#i-need-to-understand-the-problem), [let Graft make the decisions](./workflows.md#i-want-graft-to-make-the-decisions) or [use a roadmap](./workflows.md#i-need-several-pull-requests) for several pull requests in the same repo.

## What happens in each repo

- **Branches.** Graft creates a feature branch when you're on the default branch or the plan's base branch. Otherwise, it stays on your branch and asks before proceeding if you're missing commits from the recorded base.
- **Pull requests.** Graft opens one per changed GitHub repo. It reports any repo without a GitHub remote. Add `no PR` to skip pull requests for all repos, or name the repo to skip.
- **Settings.** During the build, each repo supplies its [reviewer model](./settings.md#commonreviewermodel) and [pull request state](./settings.md#prstate). The folder supplies the [other settings](./settings.md#how-settings-combine).

## Add a missing repo

Put the command to add the repo in `products/CLAUDE.md` or a parent folder's `CLAUDE.md`. Without a command, Graft asks you for one. [`/graft:yolo`](./commands.md#graftyolo) stops instead.

For a brand new repo, the command must create at least one commit and set up an `origin` that Graft can push to.

Back to the [README](../README.md).
