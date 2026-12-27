# Graft

Graft is a Claude Code plugin that takes a task from idea to pull request. It plans the work with you, builds it in milestones, reviews the changes and runs your checks.

[Watch it run in the simulator](https://pleb.github.io/graft/).

You get your own copy of Graft. Tell it how you like to work and it changes that copy. When you update, Graft uses the intent behind each change to keep it working.

Quick reference: [Commands](./docs/commands.md), [Settings](./docs/settings.md) and [Customise Graft](./docs/customise.md).

If something isn't working, see [Troubleshooting](./docs/troubleshooting.md).

## Why Graft

Using Graft costs more tokens than working directly with Claude. Graft uses those extra tokens to look for gaps in the plan, check assumptions with you and review the work as it goes.

**Catch wrong assumptions early.** Should a dark mode setting reset when the app closes, stay on this device or sync across devices through your account? Asking up front can save you from rebuilding the feature later. If Graft asks more questions than you'd like, [several settings let you reduce them](#fewer-questions).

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
Claude, install Graft https://raw.githubusercontent.com/pleb/graft/v1/agent-install.md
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

Choose one of five commands to start a task.

| Start a task                          | Run                                                         | You get                                        |
| ------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| Plan and build in one session         | [`/graft:execute`](./docs/commands.md#graftexecute)         | A pull request                                 |
| Let Graft make the decisions          | [`/graft:yolo`](./docs/commands.md#graftyolo)               | A pull request ready for review                |
| Agree on a plan before building       | [`/graft:plan`](./docs/commands.md#graftplan)               | A plan file for `/graft:orchestrate`           |
| Get the facts before deciding         | [`/graft:research`](./docs/commands.md#graftresearch)       | A report for `/graft:plan` or `/graft:execute` |
| Split a large task into several plans | [`/graft:roadmap`](./docs/commands.md#graftroadmap)         | A roadmap of plans for `/graft:orchestrate`    |
| **Continue a task**                   |                                                             |                                                |
| Build a saved plan or roadmap         | [`/graft:orchestrate`](./docs/commands.md#graftorchestrate) | One or more pull requests                      |

![Graft's flow: /graft:roadmap, /graft:research, /graft:plan and /graft:execute are where you begin. /graft:roadmap works with you and plan's agents to write a roadmap with its child plans. It runs plan's phase and can run research's, shown with a dotted arrow for optional. /graft:research works with you, a researcher, an experimenter and an adversarial reviewer to write a research report, which /graft:plan takes as context. /graft:plan works with you, a researcher and two reviewers to write a plan file. /graft:orchestrate has a worker implement each milestone and commits it, with two reviewers alongside, then comment-editor and docs-editor clean up, leaving commits on a branch, and it raises a PR through /graft:pr, which pushes the branch and opens a PR with screenshots. /graft:execute runs plan and then orchestrate in one session with you deciding, ending in a PR with screenshots. /graft:yolo runs the same with the agent deciding, ending in a ready PR with screenshots. /graft:diff publishes a claude.ai artifact for you to review the changes and comment on, then Claude acts on your feedback.](./docs/assets/flow.svg)

**[Choose a workflow](./docs/workflows.md)** walks through each starting point with an example.

## Make it yours

You can change how Graft works without repeating the same instructions on every task.

- **Change a default.** In [`/graft-settings`](./docs/commands.md#graft-settings), set [`pr.state`](./docs/settings.md#prstate) to `ready` to skip the draft stage for new pull requests.
- **Teach Graft a new rule.** Use [`/graft:modify`](./docs/commands.md#graftmodify) to describe what you want in plain language. For example, ask Graft to include a rollback plan whenever it changes a database schema.
- **Learn from past tasks.** [`/graft:tune`](./docs/commands.md#grafttune) suggests changes based on corrections you keep making. You choose which ones to keep.

[Customise Graft](./docs/customise.md) has more examples you can try.

### Keep your changes when you update

Graft calls a change made with `/graft:modify` a **mod**. After you approve the plan, Graft makes the change and two reviewers check it. Graft records what you wanted and why in `MODS.md`, then pushes the mod to your private `my-graft` repo.

Run [`/graft:update`](./docs/commands.md#graftupdate) to get the latest changes. Graft uses `MODS.md` to resolve conflicts and asks you when it needs help. Before upgrading to a new version, it explains what's changing and asks you to confirm.

Run `/reload-plugins` after a mod or an update to load the changes in Claude Code.

Graft lets you know at the start of a session when an update is available. Use [`update.notify`](./docs/settings.md#updatenotify) to change how often you hear about updates or turn notices off.

![How your copy of Graft stays current, in two lanes. Where Graft lives: /graft:update merges the latest Graft from pleb/graft, the upstream, into your clone at ~/.my-graft, keeping your mods, and offers new versions. The clone pushes to your private repo <login>/my-graft, and your other machines pull from it. Using and changing it: Claude Code loads Graft from the clone, and /reload-plugins picks up changes. In Claude Code, Graft tells you to run /graft:update when it is due. You run /graft:modify and /graft:tune. /graft:modify commits a mod to the clone, recorded in MODS.md. /graft:tune finds corrections you keep making and turns the ones you pick into mods through /graft:modify.](./docs/assets/update.svg)

### Uninstall Graft

Run [`/graft:uninstall`](./docs/commands.md#graftuninstall) to remove the plugin and its local clone. Graft shows you any uncommitted changes and asks before deleting `~/.my-graft`. Your private `my-graft` repo stays on GitHub.

## Working across repos

When one change spans several repos, run Graft from the folder that contains them. Graft works on a branch in each repo it changes and links the pull requests to each other. [Work across repos](./docs/workspaces.md) shows how to turn it on.

## Interstocks

An interstock is a team's shared copy of Graft. Use one when you want everyone to get the same changes, while each person keeps their own private copy. [Share Graft across a team](./docs/interstocks.md) covers setting one up, joining one and maintaining it.

## Settings

Use a setting when Graft already has an option for what you want. Run [`/graft-settings`](./docs/commands.md#graft-settings) to change your defaults, or override them for one repo or folder. [Graft settings](./docs/settings.md) lists every setting and how they combine.

### Fewer questions

When Graft asks more than you'd like, [these settings](./docs/settings.md#fewer-questions) let it decide for you and say what it chose. For the fewest questions, use [`/graft:yolo`](./docs/commands.md#graftyolo), which asks only when the request is unclear.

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
