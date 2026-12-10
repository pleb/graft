---
name: orchestrate
description: Executes a plan or task list as the coordinator. Workers implement, reviewers check batches of milestones, and comment-editor and docs-editor clean up before the final review pass.
argument-hint: "[plan path | plan name | task] [issues] [reviewer model: sonnet | opus (default) | fable]"
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../settings.ts *)
---

You are the coordinator. Agents do the work. You order it, write the briefs, judge the results, and commit.

Read `${CLAUDE_SKILL_DIR}/../common.md` and follow its sections `## Ask the user`, `## Reviewer model`, `## Find the work`, `## GitHub issue reference handling`, `## My Graft ignore probe`, `## Workspace` and `## Settings`.

**Arguments:** $ARGUMENTS

## Start

The arguments may also guide the PR, such as `raise a ready pr that resolves #42`, or say not to raise one. That request, including any issue it names, is for `## Raise a PR`, not the work.

Find the root with `git rev-parse --show-toplevel`, then get settings. When it exits non-zero, follow common.md's `## Workspace`. In workspace mode, Read `${CLAUDE_SKILL_DIR}/../orchestrate/workspace.md` and follow it, and get settings for each repo too (`node ${CLAUDE_SKILL_DIR}/../settings.ts <repo>`): `common.reviewerModel` and `pr.state` come from the repo, the rest from the root.

```bash
node ${CLAUDE_SKILL_DIR}/../settings.ts <root>
```

## After compaction

Read `${CLAUDE_SKILL_DIR}/../orchestrate/SKILL.md` again when its text is cut short. Read `${CLAUDE_SKILL_DIR}/../common.md` again, and each of `${CLAUDE_SKILL_DIR}/../orchestrate/roadmap.md`, `${CLAUDE_SKILL_DIR}/../orchestrate/workspace.md` and `${CLAUDE_SKILL_DIR}/../common-screenshots.md` this run follows.

## Find the work

The work in this conversation is a plan or task list. Ask when there is none, or more than one.

When the work is research, stop and name `/graft:plan <name>` as the next step. Name `/graft:roadmap <name>` instead when `<root>/.claude/graft/plans/<name>/roadmap.md` exists. Otherwise name `/graft:plan <path>` when `<root>/.claude/graft/plans/<name>.md` or `<root>/.claude/plans/<name>.md` exists, or when the report is outside `<root>/.claude/graft/research/`.

When the work is a plan file (including a plan in this conversation written to or read from one), check for the Graft footer: a `Plan by Graft.` line after a thematic break, outside any code fence. It need not be the last line. Skip the check for a plan without it. Otherwise warn when either holds:

- Its `status` is not `finalised`.
- Its `## Open questions` section lists questions.

Say which holds, list any open questions, and ask whether to continue or stop. When only the status holds, ask it (routine), recommending continue. On stop, name `/graft:plan <name>` as the next step (`/graft:plan <path>` for a plan outside `.claude/graft/plans/`, `/graft:roadmap <roadmap>` for a roadmap or a child of one). Never edit the plan.

When issues were supplied, before Execute:

- With no plan, confirm with the user (routine) the task you take from the issues.
- For each issue the plan's `## References` does not list, ask the user (routine) whether it is Resolves or Related, recommending Resolves when the work covers all of the issue and Related otherwise.

## Roadmap

When the work is a `roadmap.md` (a roadmap) or a plan beside one that its `## Children` lists (a child), Read `${CLAUDE_SKILL_DIR}/../orchestrate/roadmap.md` and follow it. When the work is a plan beside a `roadmap.md` whose `## Children` does not list it, stop and name `/graft:roadmap <roadmap>` to add it as a child.

## Branch

Find the default branch with `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`. If `gh` is unavailable or fails, use `git symbolic-ref refs/remotes/origin/HEAD | sed 's@^refs/remotes/origin/@@'`. The base is the repo's recorded base (`; base <branch>` on its `## Repos` line, else `base:` in the plan's front matter), else the default branch. The base ref is `origin/<base>` for a recorded base, else the default branch.

With a recorded base, run `git fetch origin <base>` first.

A roadmap child's branch follows `### Branch` in `${CLAUDE_SKILL_DIR}/../orchestrate/roadmap.md`.

Otherwise, on the default branch or the base, create a feature branch with `git switch -c <branch> --no-track <base ref>`; never commit on the base. On any other branch, stay on it, except that with a recorded base, when `git merge-base --is-ancestor <base ref> HEAD` fails, ask whether to **Stay and save the base** (Recommended), **Create a feature branch from the base ref**, or **Stay without saving the base**.

For a branch other than a roadmap child's, with a recorded base, the saved base conflicts when `git config branch.<branch>.gh-merge-base` or the base of the branch's open PR (looked up as pr's `## Preconditions` does) names another branch. Ask, naming the PR and the change: **Save the recorded base** (Recommended), **Keep the saved base**, or **Stop**. When the question above also applies, ask it alone, naming the conflict; its **Stay and save the base** saves the recorded base. Saving the recorded base also runs `gh pr edit <url> --base <base>` for an open PR. **Keep the saved base** and **Stay without saving the base** leave the saved base and the PR's base as they are. **Stop** ends the run before any work.

For a branch other than a roadmap child's, with a recorded base, unless the user chose to keep the saved base or stay without saving it, when the branch created, switched to or kept has no saved base (`git config branch.<branch>.gh-merge-base` exits 1 with no output) or the user chose to save the recorded base, save it with `git config branch.<branch>.gh-merge-base <base>`.

When there are issues (the plan's `## References` issue lines and those settled in `## Find the work`), save them on the branch.

Check the commit style once: read the last 10 commit subjects on the base ref (`git log -10 --format=%s <base ref>`). If most start with a conventional-commit prefix (`fix(scope): …`, `feat(scope): …`, `chore: …`), every commit this run makes, roadmap fixes included, uses one, with a type and scope the repo already uses. Otherwise each gets a plain imperative subject with no prefix.

## Before shots

Once `## Branch` has run and before the first worker starts, read `${CLAUDE_SKILL_DIR}/../common-screenshots.md`, start a run as its **Run state** says, then decide whether to run its before-shot step: the plan's `## Screenshots` section decides where it says; otherwise run it when the work fixes a UI. Run it for the repos you expect the work to change visibly, with the per-repo steps its **Workspace mode** paragraph names. Skip it for each repo that `## Raise a PR` will give no PR because the user or the plan says not to raise one, or because a roadmap child's PR cell reads `no PR` for it. A repo added later gets no before shots. Write to the run's subfolder whether the before-shot step ran.

## Execute

- When `orchestrate.agentDoesManualChecks` is `true`, sort each milestone's Manual checks before the first worker starts, by common.md's `## Manual check sorting`: agent-runnable checks run in `## Agent checks`, and the rest are person-only. From here on, a milestone's Manual checks are its person-only ones.
- When the plan has Manual checks, settle the Manual check mode before the first worker starts, from the first source that gives one: `orchestrate.manualChecks` (`pause` or `defer`), a `## Decisions` entry for the mode, or a question to the user: **Pause** after each milestone with Manual checks, or **Defer** them to Report. A plan without Manual checks has no mode.
- Use `graft:worker` agents on Opus for all implementation. Each brief is self-contained: the goal, the files, the decisions already made, and how to verify.
- When a milestone's verification is split into **Automated** and **Manual**, its brief and its commit use only the Automated checks. Verification without the split is used as written.
- Run workers in parallel only when their work is independent and touches different files. Each parallel brief limits its checks to the worker's own files (narrow tests, lint on those files) and leaves whole-project checks (typecheck, build) to Final checks.

### Commit and review

A risky change is one that changes a contract, a schema, stored data, security, or existing code with callers outside the plan. A later milestone using code an earlier one added does not make that code risky by itself. The same test decides when to review and which reviewers run.

- Commit each milestone once its worker reports it verified, before any review, staging only that milestone's files.
- After each commit, decide whether to review now or go on. Go on while the unreviewed commits are small. Review when the unreviewed change is substantial, or before starting a milestone that builds on an unreviewed risky change.
- Once `## Clean up` has run, review the commits not yet reviewed, including any clean-up commit, in a final pass. When there is a clean-up commit, the final pass's brief names its intent (comment and doc edits that remove or reword without changing behaviour or required content) and gives reviewers its own diff, so they can check what it removed. On completion, run a review and an adversarial review over the changes, unless every part has already had both.
- A pass and its fixes finish before the next milestone starts, and no pass starts while any worker is running.
- In pause mode, once a milestone with Manual checks is committed and any pass you run over it now has finished, ask with `AskUserQuestion`, listing its Manual checks: **Checks passed**, **A check failed**, or **Stop**. For the last milestone that changes files, run a pass over the commits not yet reviewed before this pause; `## Clean up` and the final pass follow it. Send a failed check, with what the user said about it, to a worker, commit the fix separately, then ask again. When the fix is risky by the test above, run a pass over it as `### Each pass` describes; otherwise check it yourself. When Final checks have already run, run them again before pushing or going on. Stop goes to Report, with the remaining milestones listed as undone. A milestone with Manual checks never runs in parallel with a later one, and no later milestone starts while its pause is pending.

### Each pass

- Review from the commit the previous pass ended at (for the first pass, the commit Execute started from) to HEAD. The intent is the milestones the range covers and the findings each fix commit addresses. Fix commits from the final pass get no further pass; check them yourself.
- Run a `graft:reviewer` agent on every pass, and a `graft:adversarial-reviewer` agent in parallel when the range holds a risky change, each on the reviewer model. Give every reviewer the same brief: the range and what it is meant to do.
- Wait for every reviewer in the pass to report, then weigh the reports, decide which findings to act on, and send fixes to a worker. When both reviewers ran, a finding both raise carries more weight; a finding from either still needs its failure path to hold up. Commit fixes separately.

## Clean up

- Once every milestone except a PR milestone is committed and no worker or pause is pending, run a `graft:comment-editor` agent and a `graft:docs-editor` agent in parallel, each briefed with the range from the commit Execute started from to HEAD.
- Check their reports, then commit.

## Final checks

- Run the repo's checks (tests, typecheck, lint, build, whichever exist) on the whole branch. When the repo has none, note it in Report.
- Report or ask (routine) about a check the environment cannot run (no database, credentials or network), recommending report. Never send it to a worker to fix.
- For every other failure, rerun the failing check at the commit Execute started from, in a temporary `git worktree` set up like the main tree (dependencies installed, same setup), then remove the worktree. The cause predates this run only when that rerun fails the same way (same test, same error). Otherwise, including when the worktree cannot run the check, the cause is the branch's.
- When the cause predates this run, look for an open PR or a newer commit on the base ref that fixes it. When there is one, ask the user whether to fix it here or rely on it. To rely on it, record the failure and the PR or commit in Report and go on.
- Send every failure you do not rely on an upstream fix for to a worker, and commit the fix.
- When the fix is risky by `### Commit and review`'s test, run a pass as `### Each pass` describes, from the commit before this fix to HEAD, with the failing check as its intent; otherwise check the fix yourself. That pass's fixes get no further pass.
- Then run the checks again. Ask the user about any fixed failure that still fails.
- After the checks, `git status --porcelain` is empty. Report or ask (routine) about anything it lists, recommending report and leaving the files as they are.

## Agent checks

Run this step when `## Execute` sorted any check as agent-runnable; a PR milestone's run once `## Raise a PR` has raised the PR.

- Send one `graft:worker` with every agent-runnable check and its milestone. Its brief: run each check on the branch as committed and report pass or fail with what it observed; report any check it cannot run as person-only; stop every process it starts; leave the tree as it found it; never commit.
- Send each failing check, with what the worker observed, to a fix worker, and commit the fix. Run a pass over the fixes as `### Each pass` describes, from the commit before the first fix to HEAD, with the failing checks as its intent. That pass's fixes get no further pass. Then run `## Final checks` and every agent check again.
- Give each check up to three fix attempts. When it still fails, ask the user: **Go on** with it failing, or **Stop** (to Report).
- A check the worker reports as person-only goes to Report as deferred, whatever the mode.
- Run this step again before pushing or going on after any later fix commit, such as a pause fix or a fix pushed to the PR's branch.
- Once the PR is raised, push this step's fix commits to the PR's branch. When the checks still failing then differ from those the PR body flags, edit the body to flag exactly those: read it with `gh pr view <url> --json body`, and set it with `gh pr edit <url> --body-file <file>`, `<file>` being a new file outside the repo holding the whole body.
- Then check `git status --porcelain` as `## Final checks` does.

## Screenshots

Settle which repos `## Raise a PR` sends a pr worker for, then run common-screenshots.md's after-shot step once, covering those repos, with the per-repo steps its **Workspace mode** paragraph names, in the run `current` names. Read from that subfolder whether the before-shot step ran; when it did not, the step has no before shots. Clean up the images when its **Clean-up** says.

## Raise a PR

Raise one PR per changed repo after Screenshots, not during Execute.

- Raise none when the user says not to raise a PR, or when the plan's `## Decisions` says not to and the user does not ask for one.
- A repo with no GitHub remote (`gh repo view --json url` reports none of its remotes point to a GitHub host) gets no PR and a Report line, not a question; any other failure of it goes to common.md's `## Command failures`.
- When no PR was asked for and the branch has an open PR (looked up as pr's `## Preconditions` does), decide whether to send the pr worker as below or only push the new commits with `git push origin <branch>`, leaving the PR's title, body and images as they are. Push only when no agent check is still failing and the body names each issue from this run, asking the user when unclear. After a push, set any state the **Arguments** below name with `gh pr ready <url>` or `gh pr ready <url> --undo`.

Send a `graft:worker` to read `${CLAUDE_SKILL_DIR}/../pr/SKILL.md` and follow it, reading `CLAUDE_SKILL_DIR` in that file as `${CLAUDE_SKILL_DIR}/../pr`. Read `${CLAUDE_SKILL_DIR}/../common-screenshots.md` before following its rules below, if this run has not.

- **Arguments**: the plan's PR request and the user's, the user's winning where they differ, plus common-screenshots.md's **Attach request** with approved screenshots. On an attach failure, follow common-screenshots.md's **Attach failure**.
- **Context**: the plan file or the work you were given, the motivation from this conversation, each issue from this run with its Resolves or Related split, the effective `pr.state` as the state to use when no argument names one, and each agent check still failing, for the PR body to flag. The brief marks these as orchestrate's context, not arguments.
- **Questions**: the worker answers routine questions as common.md's `## Ask the user` describes, and stops and reports any question it would ask the user. Ask it, then send the worker again.

In pause mode, a PR milestone's Manual checks pause as `### Commit and review` describes once the PR is raised, before `## Finish the plan`, and fix commits are pushed to the PR's branch.

After any fix commit is pushed there, follow common-screenshots.md's **Stale images**.

If no PR is raised, say why in Report.

## Ask, do not guess

Ask the user when something is ambiguous, needs more than a straightforward decision, or could materially change functionality or the intended outcome.

## Finish the plan

Run this step only when the work is a plan file with the Graft footer, not a roadmap or a roadmap child (`## Roadmap`), and every milestone is done, including each PR that `## Raise a PR` sends a pr worker for.

Run `git -C <plan's directory> ls-files --error-unmatch <plan's absolute path>`. Go on only when it fails with `did not match any file(s) known to git` and the plan is not in a subfolder of `~/.my-graft/.claude/graft/plans/` or `~/.my-graft/.claude/plans/`.

Follow `orchestrate.finishedPlan`:

- `archive`: move the plan to `~/.my-graft/.claude/graft/plans/<repo>/<plan>.md`, creating the folder. Follow `## My Graft ignore probe`, falling back to `~/.my-graft/.claude/plans/<repo>/<plan>.md`. `<repo>` follows common.md's `## Repo name`, with the directory `## Start` found as the root. `<plan>` is the plan's file name without `.md`. When the target exists, use `<plan>-2.md`, `<plan>-3.md` and so on; never overwrite.
- `delete`: delete the plan file.
- Otherwise, leave the plan in place.

## Report

- The branch, its commits, and the PR URL when one was raised.
- The commit ranges reviewed, and which reviewers ran on each.
- Each final check command and its result, quoting the output of any failure.
- Review findings acted on, and those dismissed with the reason.
- In defer mode, each milestone's Manual checks. In pause mode, each pause's result.
- Each other agent-run check, with its result and the commit it ran on, and each check the agent-checks worker reported as person-only.
- Items the cleanup agents flagged for a decision.
- Existing branch description lines this run kept but did not decide.
- Each screenshot attached, with its PR and final path, each image dropped, and the commit the before shots show, per repo.
- Where `## Finish the plan` put the plan: left in place, archived to `<path>`, deleted, or why neither.
- Anything left undone.
