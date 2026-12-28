# Troubleshooting

| What happened                                                   | Try this first                                           |
| --------------------------------------------------------------- | -------------------------------------------------------- |
| [A run stopped](#a-run-was-interrupted)                         | Reopen the conversation with `/resume`.                  |
| [No pull request](#my-run-finished-without-a-pr)                | Read the final report or run `gh pr status`.             |
| [A mod hasn't taken effect](#my-mod-hasnt-taken-effect)         | Run `/reload-plugins` in Claude Code.                    |
| [A setting has the wrong value](#a-setting-has-the-wrong-value) | Check which file set it with `--explain`.                |
| [A setting disappeared](#a-setting-i-had-is-gone)               | Check the settings removed in v1.                        |
| [Graft offers a new version](#graft-offers-a-new-version)       | Review the changes before choosing whether to upgrade.   |
| [An upgrade stopped](#an-upgrade-stopped-part-way)              | Run `/graft:update` again. Leave the files in place.     |
| [You want to undo an upgrade](#go-back-after-an-upgrade)        | Check which version you came from before switching back. |

## A run was interrupted

Run `/resume` in Claude Code, select the conversation and paste this prompt.

```text
Compare the plan with the commits, uncommitted files and stashes.
Tell me what's finished, what still needs review and which checks remain.
Don't change anything yet.
```

**Check before retrying an external action.** A message or deployment may have gone through even if Graft stopped. Check the service itself. An entry in `.claude/graft/external-checks.md` counts as an attempt even without a recorded outcome.

Once you've checked the work, ask Claude to continue. If you lost the conversation, stay on the run's branch and account for uncommitted changes first.

<details>
<summary>Continue a plan or roadmap without the conversation</summary>

**Roadmap.** Run `/graft:orchestrate` with the roadmap name. Graft checks progress against the repos and asks about partially completed milestones.

**Plan.** Tell Graft which milestones are already committed. Replace the plan name and milestone count in this example.

```text
/graft:plan background-exports The first two milestones are committed.
Plan only the remaining work. Keep any outstanding manual checks.
```

Review the revised plan, run `/clear`, then `/graft:orchestrate background-exports`.

**Review the whole branch with [`/graft:review`](./commands.md#graftreview) before merging.** The new build reviews only the commits it adds.

</details>

<details>
<summary>Check the branch and stashes yourself</summary>

```bash
git status --short --branch
git log --oneline -10
git stash list
```

Compare commits with the plan in `.claude/graft/plans/`. A commit can exist before review finishes.

Look for `.claude/graft/external-checks.md` in the main checkout or, [across repos](./workspaces.md), the parent folder.

[`/graft:yolo`](./commands.md#graftyolo) may have stashed unrelated work. To inspect a stash without applying it, replace `0` with its number.

```bash
git stash show --stat --include-untracked "stash@{0}"
```

Keep files, branches and stashes until you've accounted for them.

</details>

## My run finished without a PR

Check the final report for the reason. If you no longer have it, run these commands in the affected repo.

```bash
git status --short --branch
gh pr status
```

- **PR already open.** Check it for the new commits.
- **PR skipped.** Look for `no PR` in your request, the plan's **Decisions** section or a rule in `~/.my-graft/MODS.md`.
- **No GitHub remote.** Connect the repo to GitHub or open the request on its hosting service.
- **Build stopped.** [Finish the run](#a-run-was-interrupted) first.

To publish now, check you're on the intended feature branch and all changes are committed. Run [`/graft:pr`](./commands.md#graftpr) to push and open a PR. It rewrites the title and body of an existing PR.

For a roadmap, check the **PR** column in `roadmap.md`. For work across repos, check each repo separately.

## My mod hasn't taken effect

Run `/reload-plugins`, then retry the command you changed. If it still behaves the old way, check `~/.my-graft/MODS.md`.

- **The mod is listed.** Describe the behaviour you expected with [`/graft:modify`](./commands.md#graftmodify) to revise it.
- **The change was interrupted.** Reopen the conversation with `/resume` and ask Claude to finish it.
- **You made it elsewhere.** Push the mod from the other machine or merge the team PR. Run `/graft:update` in your own copy, then `/reload-plugins`.
- **You switched versions.** Check the old branch. A mod left on `main` can be recreated with `/graft:modify`.

## A setting has the wrong value

Run this in a terminal from the project folder.

```bash
node ~/.my-graft/skills/settings.ts "$PWD" --explain
```

Find the setting's `value` and `source`. After changing the setting, run the command again to verify the result.

| Source                    | Where to look                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------ |
| `Default`                 | Built-in value. Set your own with [`/graft-settings`](./commands.md#graft-settings). |
| `Defaults`                | Top level of `~/.my-graft/graft-settings.json`                                       |
| A pattern like `~/work/*` | Path override in the same file                                                       |
| A file path               | The named settings file                                                              |

Fix any JSON errors first. Graft ignores unrecognised values. Check the [allowed values](./settings.md) and [which settings take precedence](./settings.md#how-settings-combine).

If the value is correct, check your command arguments and mods. [`/graft:yolo`](./commands.md#graftyolo) overrides some settings. [`update.notify`](./settings.md#updatenotify) only reads your top-level preference.

## A setting I had is gone

Graft v1 removed six settings. Check `~/.my-graft/MODS.md` first. The upgrade may already have kept the behaviour as a mod.

<details>
<summary>Removed settings and prompts to restore the old behaviour</summary>

| Removed setting                     | What to use instead                                                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `pr.mode`                           | [Open PRs automatically only in yolo and roadmaps](./customise.md#raise-prs-automatically-only-in-yolo-and-roadmaps)                    |
| `orchestrate.agentDoesManualChecks` | [Leave manual checks to me](./customise.md#never-run-manual-checks). To match the old default, add `This doesn't apply to /graft:yolo.` |
| `orchestrate.manualChecks`          | [Ask how to handle checks](./customise.md#ask-how-to-handle-manual-checks) or [pause for them](./customise.md#pause-for-manual-checks)  |
| `plan.manualChecksQuestion`         | No replacement needed. Graft no longer asks this question.                                                                              |
| `orchestrate.finishedPlan`          | [Back up](./customise.md#back-up-finished-plans) or [delete](./customise.md#delete-finished-plans) finished plans                       |
| `diff.fileList`                     | [Start with a flat file list](./customise.md#start-the-diff-file-list-flat)                                                             |

Run `/reload-plugins` after adding a mod.

</details>

## Graft offers a new version

You can stay on your version. Run `/graft:update` to review the [upgrade](./commands.md#new-versions). It can apply updates to your current version, but it asks before upgrading even in `auto` mode.

After upgrading, run `/reload-plugins`.

### An upgrade stopped part-way

Run `/graft:update` again. Leave `~/.my-graft` intact so Graft can resume the upgrade or offer it again.

- **Git won't overwrite a file.** Move the named file outside the clone, then retry.
- **Moving from `main` to `next`.** If Graft doesn't resume the move, run `/graft:update next`.
- **Team copy.** Retry in the team clone. See [Upgrade a team copy](./interstocks.md#upgrade-to-a-new-version).

### Go back after an upgrade

- **Joined `next` from a numbered version?** Follow [Going back](./commands.md#going-back).
- **Managing a team copy?** See [Go back from next](./interstocks.md#go-back-from-next).
- **Installed on this version?** There is no earlier branch to restore.

**Upgraded your own copy from `main` to `v1` or `next`?** Check that `git -C ~/.my-graft status --short` shows no changes. Then paste this prompt into Claude Code.

```text
Undo my Graft upgrade by following the Undo section of ~/.my-graft/agent-upgrade.md.
```

Graft restores `main` as your default branch. Run `/reload-plugins`. Mods and settings changed on the newer branch stay there.
