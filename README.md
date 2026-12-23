# Graft

Graft is a Claude Code plugin that takes a task from idea to pull request. It plans the work with you, builds it in milestones, reviews the changes and runs your checks.

[Watch it run in the simulator](https://pleb.github.io/graft/).

You get your own copy of Graft. Tell it how you like to work and it changes that copy. When you update, Graft uses the intent behind each change to keep it working.

Quick reference: [Commands](./docs/commands.md), [Settings](./docs/settings.md) and [Customise Graft](./docs/customise.md).

If something isn't working, see [Troubleshooting](./docs/troubleshooting.md).

## Why Graft

Graft asks questions early so you can catch a wrong assumption before it turns into code. Should a dark mode preference follow you across devices or stay on the device where you set it? The answer can change where Graft stores it. You can [cut down on questions](#fewer-questions).

With `/graft:plan`, you can read the plan before Graft changes any code. Each milestone gets its own commit, so you can follow the work as it lands on your branch.

Running several agents costs more tokens than a plain session. Those extra tokens give you two independent reviews before you merge. One reviewer looks for bugs. The adversarial reviewer looks for ways the change could fail even if the tests pass. Each reports a finding only when it can show how the change would fail.

## Install

You need:

- git, with a name and email set for commits
- Node 24 or later
- the [GitHub CLI](https://cli.github.com/), signed in with `gh auth login`
- Claude Code 2.1.273 or later to customise or update Graft

Paste this into Claude Code:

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

Start from what you want to do:

| What you want                             | Run                                                         | You end up with                                  |
| ----------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------ |
| Plan and build a small job in one session | [`/graft:execute`](./docs/commands.md#graftexecute)         | A pull request                                   |
| Let Graft make the decisions              | [`/graft:yolo`](./docs/commands.md#graftyolo)               | A pull request ready for review                  |
| Agree on a plan you can read first        | [`/graft:plan`](./docs/commands.md#graftplan)               | A plan file                                      |
| Get the facts before deciding             | [`/graft:research`](./docs/commands.md#graftresearch)       | A report to plan from                            |
| Split work that is too big for one plan   | [`/graft:roadmap`](./docs/commands.md#graftroadmap)         | A roadmap of plans that each merge on their own  |
| Build a plan or roadmap you have          | [`/graft:orchestrate`](./docs/commands.md#graftorchestrate) | A pull request, or a stack of them for a roadmap |

![Graft's flow: /graft:roadmap, /graft:research, /graft:plan and /graft:execute are where you begin. /graft:roadmap works with you and plan's agents to write a roadmap with its child plans. It runs plan's phase and can run research's, shown with a dotted arrow for optional. /graft:research works with you, a researcher, an experimenter and an adversarial reviewer to write a research report, which /graft:plan takes as context. /graft:plan works with you, a researcher and two reviewers to write a plan file. /graft:orchestrate has a worker implement each milestone and commits it, with two reviewers alongside, then comment-editor and docs-editor clean up, leaving commits on a branch, and it raises a PR through /graft:pr, which pushes the branch and opens a PR with screenshots. /graft:execute runs plan and then orchestrate in one session with you deciding, ending in a PR with screenshots. /graft:yolo runs the same with the agent deciding, ending in a ready PR with screenshots. /graft:diff publishes a claude.ai artifact for you to review the changes and comment on, then Claude acts on your feedback.](./docs/assets/flow.svg)

[Choose a workflow](./docs/workflows.md) walks through each one with an example. It also covers reviewing the result with `/graft:diff`, `/graft:review` and `/graft:pr`.

## Make it yours

For one task, put the instruction in your request. For a change you want to keep, tell Graft how to work next time.

| What you want                               | Where to start                                                                                                    |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Skip the PR this time                       | Add `no PR` to the request                                                                                        |
| Open new PRs as ready for review by default | Set [`pr.state`](./docs/settings.md#prstate) to `ready` in [`/graft-settings`](./docs/commands.md#graft-settings) |
| Open PRs only when you ask                  | [`/graft:modify Only open a pull request when I ask for one.`](./docs/commands.md#graftmodify)                    |
| Find corrections you keep repeating         | [`/graft:tune`](./docs/commands.md#grafttune)                                                                     |
| Share a workflow with your team             | [An interstock](./docs/interstocks.md)                                                                            |

`/graft:modify` agrees the change with you, makes it and has both reviewers check it. It records the intent in `MODS.md` and pushes the change to your `my-graft` repo. `/graft:tune` proposes changes from corrections you have repeated, and you choose which to keep. [Customise Graft](./docs/customise.md) has prompts for common changes.

[`/graft:update`](./docs/commands.md#graftupdate) merges the latest Graft into your copy and asks about any conflict it can't resolve from a mod's intent. A new version can change how Graft works. Update shows what changes and asks before it upgrades you.

Run `/reload-plugins` after a change or an update to pick up the edits. Graft tells you at the start of a session when an update is waiting, and [`update.notify`](./docs/settings.md#updatenotify) changes how often, or turns it off.

![How your copy of Graft stays current, in two lanes. Where Graft lives: /graft:update merges the latest Graft from pleb/graft, the upstream, into your clone at ~/.my-graft, keeping your mods, and offers new versions. The clone pushes to your private repo <login>/my-graft, and your other machines pull from it. Using and changing it: Claude Code loads Graft from the clone, and /reload-plugins picks up changes. In Claude Code, Graft tells you to run /graft:update when it is due. You run /graft:modify and /graft:tune. /graft:modify commits a mod to the clone, recorded in MODS.md. /graft:tune finds corrections you keep making and turns the ones you pick into mods through /graft:modify.](./docs/assets/update.svg)

[`/graft:uninstall`](./docs/commands.md#graftuninstall) removes the plugin and deletes `~/.my-graft`. It shows you what is uncommitted there and asks first. Your private `my-graft` repo on GitHub stays.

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
