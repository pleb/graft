# Work across repos

Run Graft from the folder that contains the repos you want to change. Research, plan, roadmap, execute, orchestrate and yolo all work this way.

This example has a web app and an API in a folder called `products`. The folder must not be a git repo, or inside one.

```text
products/
├── .claude/
│   └── graft-settings.json
├── api/
└── web/
```

## Turn it on

```json
{ "plan": { "outsideRepoPlans": "here" } }
```

Save this in the parent folder's settings file and start Claude Code in that folder. Here, the file is `products/.claude/graft-settings.json` and you start in `products/`, not in `products/web/` or `products/api/`.

[`plan.outsideRepoPlans`](./settings.md#planoutsiderepoplans) describes the other values. Your home folder can't be the parent folder.

## Plan and build

From `products/`, describe the whole change:

```text
/graft:plan add a display name to the API and show it in the web app
```

Graft saves the plan in `products/.claude/graft/plans/`. Its `## Repos` section lists each repo the work changes, and each milestone names the repos it touches.

When you're happy with the plan, stay in `products/` and run `/clear`, then build it by name. For `display-name.md`, run:

```text
/graft:orchestrate display-name
```

Each repo gets its own branch and commits, and Graft runs that repo's checks in it. A repo that is on its default branch gets a new feature branch. One that is already on another branch stays there, though Graft asks first if that branch doesn't include the base branch the plan records.

Graft raises a pull request for each GitHub repo it changed and links them to each other. It doesn't raise one for a repo without a GitHub remote, and says so in its report. Add `no PR` to the request if you don't want any.

During a build, the reviewer model and [`pr.state`](./settings.md#prstate) come from each repo's settings, and the rest come from the folder. See [How settings combine](./settings.md#how-settings-combine).

For work that needs several pull requests in a repo, [use a roadmap](./workflows.md#i-need-several-pull-requests) from the same folder.

## Add a missing repo

When the work needs a repo that isn't in the folder yet, Graft adds it with the command your instructions give. Put that command in the folder's `CLAUDE.md`, or in a parent folder's. If there isn't one, Graft asks you for it. [`/graft:yolo`](./commands.md#graftyolo) stops instead of asking.

A brand new repo needs a command that creates it with at least one commit and an `origin` that Graft can push to.

Back to the [README](../README.md).
