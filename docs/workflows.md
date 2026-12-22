# Choose a workflow

Start with the decision you want to make next. You can investigate a problem, agree on a plan or go straight from a request to a branch.

These are alternative starting points, so pick the one that fits. The examples use a web app with a settings page. [Graft commands](./commands.md) lists every command and its arguments, and the [README](../README.md) covers installing Graft.

## I need to understand the problem

Research investigates a question with you and never changes your code.

```text
/graft:research why does the settings page flash white on load?
```

You end up with a report in `.claude/graft/research/<name>/report.md`. Graft tells you its name when the research concludes. Run `/clear`, then give the name to `/graft:plan` or `/graft:execute`. If the report is called `settings-page-flash`, plan the fix with:

```text
/graft:plan settings-page-flash
```

See [`/graft:research`](./commands.md#graftresearch).

## I want to plan and build together

Execute suits a job small enough to plan and build in one session.

```text
/graft:execute add a dark mode toggle to the settings page
```

You answer the planning questions. Graft reviews the plan and starts building in the same conversation. If planning didn't raise a question for you, Graft asks whether to go ahead before it builds.

The build runs on a branch. A worker agent builds each milestone (a step small enough to build and check on its own) and Graft commits it. Two reviewers check the milestone commits before the run ends: one looks for bugs, the other for reasons the change shouldn't ship.

Graft then pushes the branch and opens a pull request, as a draft unless you ask for a ready one or change [`pr.state`](./settings.md#prstate). It attaches screenshots when the work changes a UI it can capture. Add `no PR` to the request if you don't want one.

See [`/graft:execute`](./commands.md#graftexecute).

## I want to read the plan first

Plan writes a Markdown file you can read and edit. It doesn't build anything.

```text
/graft:plan add a dark mode toggle to the settings page
```

Open the Markdown file Graft reports. It's in your repo's `.claude/graft/plans/` folder. Ask for revisions while you still have the planning conversation. When you're happy with the plan, run `/clear`, then start the build with the plan's name.

```text
/clear
```

The plan's name is its file name without `.md`. For `.claude/graft/plans/dark-mode.md`, run:

```text
/graft:orchestrate dark-mode
```

`/clear` starts the build with an empty context, and Graft reads the plan from the file. The build runs as it does for execute, and ends in a pull request unless you say not to raise one.

To revise the plan in a later conversation, name it when you run `/graft:plan`. See [`/graft:plan`](./commands.md#graftplan) and [`/graft:orchestrate`](./commands.md#graftorchestrate).

## I want Graft to make the decisions

Yolo plans and builds as execute does, but asks you only when the request is unclear.

```text
/graft:yolo add a dark mode toggle to the settings page
```

Graft records each decision it makes in the plan's `## Decisions` section and lists them in its report.

Before it starts, Graft sorts the uncommitted changes in your repo:

- Changes related to the request go on the branch, in a commit of their own.
- Unrelated changes are stashed. Graft puts them back once its pull request work has settled, if they apply cleanly. Otherwise its report names the stash it left.
- Files that look like secrets, such as `.env`, are never committed. Untracked ones stay where they are, and changes to tracked ones are stashed.

New pull requests open ready for review unless you name a state. If the branch already has a draft open, Graft marks it ready too. Graft doesn't merge either one.

Yolo doesn't give itself permission for a check that affects something outside the repo, such as sending a message. It lists the check in its report unless you allowed it.

See [`/graft:yolo`](./commands.md#graftyolo) for the full behaviour, including roadmaps.

## I need several pull requests

A roadmap splits work that is too big for one plan into child plans that can each merge and be tested on their own.

```text
/graft:roadmap add themes across the web app and component library
```

If the web app and component library are separate repos, run this from the folder that holds them, set up as [Work across repos](./workspaces.md) describes.

Graft works through the planning questions with you, then writes `.claude/graft/plans/<name>/roadmap.md` with a plan for each child beside it. Don't commit that folder, because orchestrate stops if git tracks it. Read the plans, run `/clear`, then build the roadmap by name. If it's called `themes`, run:

```text
/graft:orchestrate themes
```

Graft asks how to move between children: stop after each one, continue automatically or choose where to stop. It builds them as stacked pull requests:

- **Branches.** Each child's branch starts from the branch of the previous unmerged child that changes the same repo, so a child doesn't wait for a merge.
- **Dependencies.** A child runs once the children it needs are built: their milestones are done, their checks passed and their pull requests raised.
- **Progress.** A table in `roadmap.md` tracks each child's state.

Building a child doesn't merge it. You can review its pull request while Graft builds the next one. If you want changes to a child that hasn't merged, revise the roadmap with `/graft:roadmap themes`, then run orchestrate again.

You do the merging. Within each repo, merge from the bottom of the stack up. Use a merge commit and delete each branch as you go, so GitHub points the next pull request at the right base. The report gives the order across repos.

Then run `/graft:orchestrate themes` again. Graft checks what has merged and builds any child that's left. Once every child has merged, it runs the roadmap's end-to-end checks on the result.

By default the plans stay as local files. Add `github` to the roadmap command, or set [`roadmap.publish`](./settings.md#roadmappublish), to publish them as a parent issue with a sub-issue for each child. See [`/graft:roadmap`](./commands.md#graftroadmap).

## What happens when the conversation fills up?

Claude can compact a conversation while Graft is working. During orchestration, Graft has instructions to reread the rules it needs. For a roadmap it also checks the recorded progress against the repos.

Commits and saved plans stay on disk, but Graft doesn't save every decision it makes during a run. A compacted conversation can lose some of that detail.

Use `/clear` between a saved plan and a new build. Clearing an active build starts a new conversation without what the build had worked out. Your commits and files stay, and Claude Code's `/resume` can reopen the earlier conversation.

## How do I review the result?

Start with the report at the end of the run. It lists the checks Graft ran and the ones left for you. Then choose by what you want to do.

### Comment on the changes yourself

This publishes your branch's changes against the default branch, uncommitted ones included, as a claude.ai artifact. The artifact is private until you share it. Graft asks which untracked and sensitive-looking files to include.

```text
/graft:diff
```

Comment on lines, hunks or files, and send each comment to Claude from the page. By default, Graft replies and waits for your go-ahead before it changes code. See [`/graft:diff`](./commands.md#graftdiff).

### Ask for a review

This runs both reviewers and shows you what they found. It doesn't publish anything unless you then choose findings to post to the pull request.

```text
/graft:review
```

If your branch has an open pull request, Graft offers to review that. Otherwise it reviews the branch, with your uncommitted and untracked changes. To review another pull request in the repo, add its number. You can also have Graft fix the findings you pick. See [`/graft:review`](./commands.md#graftreview).

### Open or update a pull request

This pushes your branch to GitHub and opens a pull request, as a draft by default. If the branch already has one open, Graft rewrites its title and body. A new pull request can include screenshots, and an uploaded image can't be taken back.

```text
/graft:pr
```

You usually don't need this command, because orchestrate, execute and yolo raise the pull request themselves. Use it when you asked for no PR and changed your mind, or for a branch you built without Graft. Commit your changes first. See [`/graft:pr`](./commands.md#graftpr).
