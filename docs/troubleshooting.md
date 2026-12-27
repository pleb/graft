# Troubleshooting

Find the heading that matches what you see. The shell commands on this page only read, so running them doesn't change anything.

- [My mod hasn't taken effect](#my-mod-hasnt-taken-effect)
- [A setting has the wrong value](#a-setting-has-the-wrong-value)
- [Graft offers a new version](#graft-offers-a-new-version)
- [A setting I had is gone](#a-setting-i-had-is-gone)
- [My run finished without a PR](#my-run-finished-without-a-pr)
- [A run was interrupted](#a-run-was-interrupted)

Your clone is `~/.my-graft`, the copy of Graft that Claude Code loads. A mod is a change you made to it with [`/graft:modify`](./commands.md#graftmodify).

## My mod hasn't taken effect

Most likely, Claude Code is still using the version of Graft it loaded before the change. Load the new one:

```text
/reload-plugins
```

Then run the command the mod changes. If it still behaves the old way, check that the mod is in your clone:

```bash
git -C ~/.my-graft status --short --branch
git -C ~/.my-graft log --oneline -5
```

A finished mod is a commit named after the change, with a row in `~/.my-graft/MODS.md`. What to do next depends on what you find:

- **The commit and the row are there.** The mod may not say what you meant. Read its row, then describe the behaviour you expected with `/graft:modify`. Graft revises the mod you have.
- **There are uncommitted files.** `/graft:modify` stopped before it finished. Go back to that conversation and ask Claude to finish. If you can't, run `/graft:modify` again, and it works through those files with you before it starts.
- **It isn't there, and you made it on another machine.** Run [`/graft:update`](./commands.md#graftupdate), which brings in the mods you pushed, then `/reload-plugins`.
- **It isn't there, and you changed version since.** Mods made on a newer version stay on its branch when you [go back](#go-back-after-an-upgrade). The first line of the status output names the branch you're on.
- **It isn't there, and you upgraded from `main`.** You [pick which mods to bring](./commands.md#new-versions), and one can fail to rebuild. Either way, it's still on `main`. To add it to this version, describe it with `/graft:modify`.
- **You made it in a team copy.** Its pull request needs merging first. Then run `/graft:update` for your own copy, and `/reload-plugins`.

If `/graft:modify` stops and tells you to run `/graft:update`, an upgrade or a change of version is unfinished. Run `/graft:update`, then try your mod again.

The mod is working when the command behaves the way its row in `MODS.md` describes.

## A setting has the wrong value

Most likely, another settings file or a path override replaces the value you set. From the project's root folder, ask Graft which one it uses:

```bash
node ~/.my-graft/skills/settings.ts "$PWD" --explain
```

It prints each setting with its `value` and its `source`:

| `source`                  | Where the value comes from                                     |
| ------------------------- | -------------------------------------------------------------- |
| `Default`                 | Graft's built-in default                                       |
| `Defaults`                | The top level of `~/.my-graft/graft-settings.json`             |
| A path such as `~/work/*` | The override for that path, in the same file                   |
| A path to a file          | That file, such as the project's `.claude/graft-settings.json` |

Change the value where the source says it is, or set it in a place that wins over that one. [How settings combine](./settings.md#how-settings-combine) has the order and an example.

If the value you set doesn't show up at all, check its spelling. Graft ignores a value it doesn't recognise. If the command reports that a file doesn't parse, fix that file first.

Run the command again. When it shows the value you want, the next Graft command you run in that project uses it.

If the value is right but Graft does something else:

- An argument wins over a setting. For example, `raise a ready PR` wins over `pr.state`.
- [`/graft:yolo`](./commands.md#graftyolo) makes some choices whatever your settings say.
- `update.notify` counts only at the top level of `~/.my-graft/graft-settings.json`.
- A mod isn't a setting, so this output doesn't show it. A mod changes Graft's instructions. Look for one in `~/.my-graft/MODS.md`.

## Graft offers a new version

A newer version of Graft is out. A new version can remove something or change a default, so Graft asks before it moves you.

You can see what would change without upgrading. Run:

```text
/graft:update
```

Graft first brings in any updates to the version you're on. When you have those, it shows what the new version changes and asks whether to upgrade or stay. It asks in `auto` mode too. On `next`, [the offer comes before the updates](./commands.md#following-next).

- **To stay,** choose **Stay on** your version. That doesn't change anything. The next `/graft:update` offers the new version again.
- **To upgrade,** choose **Upgrade to** the new version. Your mods come with you or, from `main`, you [pick which to bring](./commands.md#new-versions). Graft asks when one can't work with the new version. Your old branch stays, so you can go back.

After an upgrade, run `/reload-plugins`. This prints the version you're on:

```bash
git -C ~/.my-graft branch --show-current
```

### Go back after an upgrade

Check that `~/.my-graft` has no uncommitted changes, then ask Claude:

```text
Undo my Graft upgrade by following the Undo section of ~/.my-graft/agent-upgrade.md.
```

That prompt is for your own copy. For a team copy, see [Go back from `next`](./interstocks.md#go-back-from-next).

Graft switches your copy to the old branch and makes that branch the default again. Run `/reload-plugins` afterwards. The new version's branch stays, along with any mods and settings you changed on it.

Where you go back to depends on how you got here:

- **You upgraded to `v1`, or moved from `main` to `next`.** You go back to `main`, even if you tested on `next` before `v1`.
- **You joined `next` from a numbered version.** Follow [Going back](./commands.md#going-back) instead.
- **You installed Graft on this version.** There is no earlier branch to go back to.

### An upgrade stopped part-way

Run `/graft:update` again, and don't clean up the clone yourself. What happens next depends on how it stopped:

- **It's still marked as unfinished.** Graft says so, asks what to do with any changed files, then carries on unless you choose to leave them.
- **It isn't marked as unfinished.** Graft offers the upgrade again. If you were moving from `main` to `next`, run `/graft:update next` instead, because Graft doesn't offer `next`.

Either way, it's finished when Graft reports the version your copy is on.

Some stops need something from you:

- **Git won't overwrite a file.** The file is ignored on the branch you're leaving, and the new branch has its own. Graft names it. Move it out of the clone or rename it, then ask Graft to carry on.
- **A team clone is on a branch called `graft/main-into-next`.** The move was interrupted while it brought in changes from the team's `main`. Run `/graft:update` in the team clone again.
- **A team copy can't move because your own copy is still on `main`.** Outside the team clone, run the command Graft gives you, then `/reload-plugins`. Then run the update in the team clone again.

[`/graft:update`](./commands.md#new-versions) has the rest, including following `next`. If you look after a team copy, see [Upgrade to a new version](./interstocks.md#upgrade-to-a-new-version).

## A setting I had is gone

Graft v1 removed six settings. If one is still in a settings file, Graft ignores it, and `--explain` doesn't list it. You can delete it from the file.

When you upgraded, Graft asked whether to keep the old behaviour as a mod wherever v1 would change it for you. Look in `~/.my-graft/MODS.md` first, because you may already have it.

To get an old behaviour back, use the matching prompt:

- **`pr.mode`.** Graft now opens pull requests and adds screenshots, as `auto` did. For `manual`, the old default, use [Raise PRs automatically only in yolo and roadmaps](./customise.md#raise-prs-automatically-only-in-yolo-and-roadmaps).
- **`orchestrate.agentDoesManualChecks`.** Graft now runs the Manual checks (a plan's hands-on checks) it can, as `true` did. For `false`, the old default, use [Never run Manual checks](./customise.md#never-run-manual-checks). That prompt goes further than the setting did, because `/graft:yolo` still ran the checks it could. To keep that, add `This doesn't apply to /graft:yolo.` to the end of the prompt.
- **`orchestrate.manualChecks`.** Graft now lists the checks left for you in its report, as `defer` did. For `ask`, the old default, use [Ask how to handle Manual checks](./customise.md#ask-how-to-handle-manual-checks). For `pause`, use [Pause for Manual checks](./customise.md#pause-for-manual-checks).
- **`plan.manualChecksQuestion`.** You don't need a prompt. This setting moved a question that Graft no longer asks.
- **`orchestrate.finishedPlan`.** Graft now leaves finished plans, roadmap folders and screenshots where they are, as `leave`, the old default, did. For `archive`, use [Back up finished plans](./customise.md#back-up-finished-plans). For `delete`, use [Delete finished plans](./customise.md#delete-finished-plans).
- **`diff.fileList`.** New diff pages now start with the file tree, as `tree` did. For `flat`, the old default, use [Start the diff file list flat](./customise.md#start-the-diff-file-list-flat).

Whichever you use, a check that affects something outside the repo still needs your permission.

After the change, run `/reload-plugins`. It worked when `MODS.md` has a row for it and your next run behaves the old way.

## My run finished without a PR

Read the report at the end of the run first. When Graft doesn't open a pull request, the report says why. The usual reasons are:

- **You asked for that.** Your request said `no PR`, or the plan's `## Decisions` has a line such as `PR: none (you)`.
- **A mod says so.** Look in `~/.my-graft/MODS.md` for one about when to open PRs.
- **The branch already had an open PR.** Graft pushed the new commits to it, so there is no new one to find.
- **The repo has no GitHub remote.** Graft doesn't push that repo or open a PR for it.
- **The run stopped early.** The report says what it couldn't get past. Fix that before you open a PR.

If you no longer have the report, look at the repo:

```bash
git status --short --branch
git remote -v
gh pr status
```

- `git status` names your branch and lists uncommitted files. `[ahead 2]` means two commits haven't been pushed. If no remote branch appears after the name, your branch isn't tracking one.
- `git remote -v` shows where the repo pushes. **A remote's address can contain a password or token, so check before you share this output.**
- `gh pr status` shows an open PR for the current branch, if there is one. It fails when the repo has no GitHub remote.

Don't push just to see what happens. Check that the branch, the remote and the commits are the ones you expect.

When they are, everything is committed and you want the PR, run this from the branch:

```text
/graft:pr
```

It pushes the branch and opens a PR, or updates the one that's open. It worked when Graft gives you the PR's address.

With no GitHub remote, `/graft:pr` can't help, and your commits are only on your machine unless you pushed them. If the repo lives on another host, open the request there. If it has no remote and belongs on GitHub, add that GitHub repo as `origin`. If the repo is new and empty, push your default branch first, so it becomes the default on GitHub and the PR has a base. Then run `/graft:pr` from the branch with your changes.

When you work across repos, check each repo the report names. For a roadmap, the Progress table in `roadmap.md` has a PR column for each child.

## A run was interrupted

A closed terminal, a crash or `/clear` can stop a run between steps. Committed work is still on the branch. The step in progress may have left uncommitted files. Look before you clean anything up:

```bash
git status --short --branch
git log --oneline -10
git stash list
```

Don't discard files, delete branches or drop stashes until you know what they hold.

### Work out what was done

- **Commits.** Graft commits each milestone, so the log shows what was finished. Uncommitted files are usually part of the next one. A commit may not have been reviewed yet.
- **The plan.** It's in `.claude/graft/plans/`. A saved plan records what you meant to build. It may not show everything that was completed, so compare it with the commits.
- **A roadmap.** The Progress table in `.claude/graft/plans/<name>/roadmap.md` shows each child's state when Graft last wrote it. It can be behind the commits.
- **Checks outside the repo.** Look for `.claude/graft/external-checks.md` in your main checkout, or in the parent folder when you work across repos. Each line is one attempt at something like sending a message or deploying, and ends with its outcome. A line with no outcome still counts as an attempt, because the check may have gone through. Look at the service itself before you run that check by hand.
- **A yolo stash.** `/graft:yolo` stashes changes unrelated to its work. If the run reached its report, the report names any stash it left. If it didn't, look for a stash made around the time the run started.

To see what a stash holds without applying it:

```bash
git stash show --stat --include-untracked "stash@{0}"
```

Restore it yourself once you're sure it's the right one and your other changes are committed.

### Carry on

If Claude Code still has the conversation, reopen it with `/resume` and ask Claude to compare the plan with the commits before it goes on. It may not pick up at exactly the same point.

Otherwise, stay on the run's branch and deal with the uncommitted files first. Commit the ones you want to keep, and ask Claude about any you don't recognise. Then:

- **For a plan,** Graft doesn't record which milestones are finished. Tell it what is done and revise the plan to cover the rest, along with the Manual checks (a plan's hands-on checks) of the finished milestones:

  ```text
  /graft:plan dark-mode the first two milestones are already committed, so plan only what is left, and keep their Manual checks as checks still to run
  ```

  When the plan looks right, run `/clear`, then `/graft:orchestrate dark-mode`. That run reviews only the commits it adds, even though its pull request says the changes were reviewed. Before you merge, run [`/graft:review`](./commands.md#graftreview) on the branch to cover the earlier ones.

- **For a roadmap,** run `/graft:orchestrate` with its name. Graft works out each child's state from the repos. For a child that was started, it asks which milestones the branch already holds.

- **For `/graft:update`,** run it again, and don't clean up `~/.my-graft` yourself. If you were upgrading, see [An upgrade stopped part-way](#an-upgrade-stopped-part-way).

You're back on track when each milestone matches a commit or is still to be built, the plan still lists the Manual checks that haven't run, and `git status` doesn't list files you can't explain. For a plan you revised this way, review the whole branch before you merge.

Back to the [README](../README.md).
