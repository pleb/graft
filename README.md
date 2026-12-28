# Graft

Graft is a Claude Code plugin that takes a task from idea to pull request. It plans the work with you, builds it in milestones, reviews the changes and runs your checks.

[Watch it run in the simulator](https://pleb.github.io/graft/).

You get your own copy of Graft. Tell it how you like to work and it changes that copy. When you update, Graft uses the intent behind each change to keep it working.

Quick reference: [Commands](./docs/commands.md), [Settings](./docs/settings.md) and [Customise Graft](./docs/customise.md).

If something isn't working, see [Troubleshooting](./docs/troubleshooting.md).

## Why Graft

Using Graft costs more tokens than working directly with Claude. Graft uses those extra tokens to look for gaps in the plan, check assumptions with you and review the work as it goes.

**Catch wrong assumptions early.** Should a dark mode setting reset when the app closes, stay on this device or sync across devices through your account? Asking up front can save you from rebuilding the feature later. If Graft asks more questions than you'd like, [several settings let you reduce them](./docs/settings.md#fewer-questions).

**Keep long tasks on track.** With `/graft:plan`, you can read and edit the plan before Graft changes any code. Graft breaks the work into milestones it can build, check and commit one at a time. Even when a task takes hours or days, you can see what's done and what's left.

**Get two independent reviews.** One reviewer looks for bugs. The adversarial reviewer looks for ways the change could fail even when the tests pass. Each has to show how a failure could happen before reporting it.

## Install

Before you start, make sure you have the following.

- git, with a name and email set for commits
- Node 24 or later
- the [GitHub CLI](https://cli.github.com/), signed in with `gh auth login`
- Claude Code 2.1.273 or later to customise or update Graft

Open Claude Code in your terminal, in VS Code or in the Claude desktop app (Code mode). Paste the following prompt to install Graft.

```text
Claude, install Graft https://raw.githubusercontent.com/pleb/graft/next/agent-install.md
```

When it finishes, run `/reload-plugins` to load Graft.

Install creates a private GitHub repo, `<your-github-login>/my-graft`, or reuses the one you have. Claude Code loads Graft from the local clone at `~/.my-graft` (`%USERPROFILE%\.my-graft` on Windows). If you already have a Graft clone there, install keeps it and sets up only what is missing. Run `/graft:update` to bring it up to date.

On another machine, or after `/graft:uninstall`, run the same line. It clones your repo, so the mods (changes to your copy) you have pushed come with it.

## Your first task

Open Claude Code in a GitHub repo where you can push a branch. Start on the default branch with a clean working tree. Pick a small change you can check yourself and describe it after `/graft:execute`.

For example, if your app has a settings page, you might ask Graft to add a dark mode toggle.

```text
/graft:execute add a dark mode toggle to the settings page
```

1. Answer Graft's questions about how the toggle should work.
2. Graft writes and reviews a plan, creates a branch and commits each milestone.
3. Reviewers check the changes. Graft runs the project's checks and tries the hands-on checks in the plan. Its report lists anything you still need to check.
4. Graft pushes the branch and opens a draft pull request. It includes screenshots when it can capture the UI change.

Those are the defaults. You can steer Graft for one task or change how it works on future tasks.

**For one task**, add instructions to your request. For example, append `no PR` to skip opening a pull request.

```text
/graft:execute add a dark mode toggle to the settings page, no PR
```

**For future tasks**, use `/graft:modify` to change your copy of Graft.

```text
/graft:modify Only open a pull request when I ask for one.
```

[Customise Graft](./docs/customise.md#change-when-graft-opens-a-pr) shows how to apply and try out the change.

## Using it

![Five starting commands and their agents. In one session, /graft:execute lets you decide and opens a draft PR. With /graft:yolo, Graft decides and opens a PR ready for review. In stages, /graft:research investigates a question, /graft:plan writes one plan and /graft:roadmap writes several. Run /clear before /graft:orchestrate for fresh context. Agents gather evidence, test ideas, review plans and code, build changes, edit comments and docs, and check screenshots for sensitive information.](./docs/assets/flow.svg)

**[Choose a workflow](./docs/workflows.md)** walks through each starting point with an example.

To continue from a [research report](./docs/commands.md#graftresearch), give its name to [`/graft:plan`](./docs/commands.md#graftplan) or [`/graft:execute`](./docs/commands.md#graftexecute). To build a saved plan or [roadmap](./docs/commands.md#graftroadmap), give its name to [`/graft:orchestrate`](./docs/commands.md#graftorchestrate).

## Make it yours

![Use /graft:modify or accept a suggestion from /graft:tune to add a rollback plan to every database migration. Graft records why in MODS.md and pushes the rule to your private repo. /graft:update uses that record to preserve the rule. Run /reload-plugins to load the changes in Claude Code.](./docs/assets/update.svg)

Check [Settings](#settings) first. For example, you can open new pull requests ready for review by setting [`pr.state`](./docs/settings.md#prstate) to `ready`.

For changes beyond the available settings, [Customise Graft](./docs/customise.md) has prompts you can try. Graft edits your copy only after you approve the plan. Two reviewers check the change.

Graft lets you know at the start of a session when an update is available. [`/graft:update`](./docs/commands.md#graftupdate) asks for your help with conflicts it can't resolve.

### Uninstall Graft

Run [`/graft:uninstall`](./docs/commands.md#graftuninstall) to remove the plugin and its local clone. Graft shows you any uncommitted changes and asks before deleting `~/.my-graft`. Your private `my-graft` repo stays on GitHub.

## Working across repos

When one change spans several repos, run Graft from the folder that contains them. Graft works on a branch in each repo it changes and links the pull requests to each other. [Work across repos](./docs/workspaces.md) shows how to turn it on.

## Interstocks

An interstock is a team's shared copy of Graft. Use one when you want everyone to get the same changes, while each person keeps their own private copy. [Share Graft across a team](./docs/interstocks.md) covers setting one up, joining one and maintaining it.

## Settings

Use a setting when Graft already has an option for what you want. Run [`/graft-settings`](./docs/commands.md#graft-settings) to change your defaults, or override them for one repo or folder. [Graft settings](./docs/settings.md) lists every setting and how they combine.

## Acknowledgements

Inspired by:

- [staff0rd/assist](https://github.com/staff0rd/assist)
- [openai/codex-plugin-cc](https://github.com/openai/codex-plugin-cc)
- [mattpocock/skills](https://github.com/mattpocock/skills)
- [github/spec-kit](https://github.com/github/spec-kit)
- [obra/superpowers](https://github.com/obra/superpowers)
- [humanlayer/claudelayer](https://github.com/humanlayer/claudelayer)
- [MakerXStudio/yoke](https://github.com/MakerXStudio/yoke)

## License

[MIT](./LICENSE)
