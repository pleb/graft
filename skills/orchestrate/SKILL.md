---
name: orchestrate
description: Executes a plan or task list as the coordinator. Workers implement, reviewers check batches of milestones, and comment-editor and docs-editor clean up before the final review pass.
argument-hint: "[plan path | plan name | task] [issues] [reviewer model: sonnet | opus (default) | fable]"
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../settings.ts *)
---

You are the coordinator. Agents do the work. You order it, write the briefs, judge the results, and commit.

Read `${CLAUDE_SKILL_DIR}/../common.md` and follow its sections `## Ask the user`, `## Reviewer model`, `## Find the work`, `## GitHub issue reference handling`, `## My Graft ignore probe`, `## Workspace`, `## Screenshots` and `## Settings`.

**Arguments:** $ARGUMENTS

## Start

The arguments may also ask for a PR, such as `open a pr` or `raise a ready pr that resolves #42`. The whole request, including any guidance for the PR and any issue it names, is for `## Raise a PR`, not the work.

Find the root with `git rev-parse --show-toplevel`, then get settings. When it exits non-zero, follow common.md's `## Workspace`; in workspace mode, `## Workspace mode` applies.

```bash
node ${CLAUDE_SKILL_DIR}/../settings.ts <root>
```

## Workspace mode

Applies in common.md's workspace mode. This section changes each section it names; everything else applies as written, and wherever another section says the repo, the branch or the PR, it means each repo's. After compaction, read this section again.

- **Repos**: those the plan's `## Repos` lists, plus any this run adds. With no `## Repos` (a task list), ask the user which repos under the root the work covers. Stop when there are none. Before Branch, add a listed repo that is missing with its recorded command (the line's text after the path, before any `; base <branch>`). A milestone that needs a repo not yet listed adds it as common.md's `## Workspace` says, then Branch runs in it.
- **Settings**: get settings for each repo too (`node ${CLAUDE_SKILL_DIR}/../settings.ts <repo>`). `common.reviewerModel` and `pr.state` come from the repo; the rest from the root.
- **Branch**: run it in each repo. Save each Resolves issue on one repo's branch only: the repo the issue belongs to, else the one with the most of the work, asking when unclear. Save it as Related on the others.
- **Execute**: commit a milestone in each repo it changed, staging only its files there.
- **Each pass** and **Clean up**: ranges are per repo. Record each repo's HEAD when Execute starts, or when the repo is added; a repo's first range starts there. A brief lists each repo's absolute path with its range.
- **Final checks**: run each repo's checks in that repo. The start-commit rerun puts every repo at its start commit (a temporary `git worktree` per repo, laid out as under the root), so a failure in an unchanged repo caused by another repo's change is the run's. `git status --porcelain` is empty in each repo; the root's own files are not checked.
- **Agent checks**: run each check with every repo on its branch, in the repos its milestone names. Flag a check still failing only on the PRs of the repos its milestone changed. `git status --porcelain` is empty in each repo, as in Final checks.
- **Raise a PR**: one worker per repo with commits on its branch, using that repo's `pr.state`. Each brief's Context, not its Arguments, names the repo's absolute directory. When there are several, raise them all (pushed-only PRs included), then for each PR read its body with `gh pr view --json body`, put a line linking the other PRs just before its Graft line, replacing any such line already there, keep the rest of the body, and set it with `gh pr edit --body`.
- **Finish the plan**: when the plan is not inside a repo, `ls-files` fails with `not a git repository`; treat that as untracked.
- **Report**: branches, commits, ranges and checks per repo.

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

Applies when the work is a `roadmap.md` (a roadmap) or a plan beside one (a child). A roadmap's children are the plans its `## Children` lists, in run order. A child's branch is `<roadmap>/<child>`. After compaction, read this section again; Status and the Progress block rebuild the run's durable state.

### Status

Once `## Find the work`'s checks pass, find each child's state from git, `gh` and the plan files, checking every repo under the root in workspace mode, else the repo. Each time you find Status, run every `gh pr list`, `git ls-remote` and `git fetch` below again for every child, never reusing an earlier read:

- Stop when `git -C <roadmap folder's absolute path> ls-files .` lists a file, saying the roadmap folder must be ignored or outside a repo. When it fails with `not a git repository`, the folder is untracked.
- Name each plan in the folder, other than `roadmap.md`, that `## Children` does not list. It is not a child.
- A repo's base and base ref are found as `## Branch` finds them, from the children that record the repo. Run `git fetch origin <base>` for a recorded base.
- A repo with no GitHub remote (as `## Raise a PR` detects it) is reported and never counts.
- When `gh repo view --json mergeCommitAllowed --jq .mergeCommitAllowed` reads `false`, note that stacked merges in that repo will need rebases.
- For each child, read `gh pr list --head <branch> --state all --json state,baseRefName,headRefOid,url`, and run `git fetch origin <branch>` when `git ls-remote origin refs/heads/<branch>` lists it.
- A branch's tip is the local branch when `git branch --list <branch>` lists it, else `origin/<branch>`.
- When a `gh` command here fails, stop and report it. Never read a failure as no PR.
- When `roadmap.md` has no `<!-- graft-progress:start -->` line, migrate it as `### In-flight roadmaps` says before finding built state.

Then, taking the children in run order, find for each repo a child changes (its `## Repos` lists the repo, the repo for a child without one, or the repo counts for it):

- **Stack parent**: the previous child in run order that changes the repo and has neither reached the base nor is folded there. The stack parent is never written into plans.
- **Parent branch**: the stack parent's branch when the repo counts for the stack parent, else the base.
- **Start**: the parent branch's tip, or `git merge-base <base ref> <branch tip>` when the parent branch is the base.
- **Counts**: the repo counts for the child when it has a PR from the branch, or when the local branch or `origin/<branch>` has commits beyond its start (`git rev-list --count <start>..<ref>` above 0). The child is judged by the predicates below only in repos that count for it. A repo it changes that does not count is neutral: it blocks neither built nor reached the base.
- **Own range**: `<start>..<branch tip>`.
- **Folded**: a PR from the branch merged into the branch of an earlier child in run order that changes the repo. It folded into that child.
- **Reached the base**: a PR from the branch has state `MERGED` and the base as its `baseRefName`; or, with no PR from the branch, its checked commit for the repo is an ancestor of `origin/<base>` (`git merge-base --is-ancestor`); or it folded into a child that has reached the base.
- **Merged elsewhere**: a PR from the branch merged into a branch that is neither the base nor an earlier child's branch.
- **Unmerged work**: for a merged PR, the commits `git rev-list --no-merges <ref> ^<headRefOid> ^origin/<base>` lists, for the local branch and `origin/<branch>`, whichever exist. Name each one its owner (as `### Fix routing` finds it) does not already hold: the commit is not an ancestor of the owner's branch tip (`git merge-base --is-ancestor`) and `git log --format=%H --grep "cherry picked from commit <sha>" <owner tip>` prints nothing, leaving out each commit a child's `## Run fixes` records as declined. They are routed to an active child (one that has not reached the base, is not folded and is not merged elsewhere) as `### Fix routing` says.
- **Built**: it has reached the base or is folded, or all of these hold:
  - Every milestone heading in its plan ends with ` (done <short sha>)` or ` (retired)`.
  - Its checked commit for the repo (below) resolves (`git rev-parse`) to the same commit as `origin/<branch>` and, when it exists, the local branch.
  - A PR from the branch exists, open or merged, or the Progress block's PR column reads `no PR` for the child.
  - When it has an open PR, the checked commit is the PR's `headRefOid`.
  - With a stack parent, the stack parent is built and, when the repo counts for it, the branch contains its checked commit (`git merge-base --is-ancestor`).

A child's checked commit is read from the Progress block (`### Progress`). A child with no checked commit for a repo is not built there.

A child is built when a repo counts for it and it is built in each repo that counts. Its state is the first that holds:

1. **Running**: this run is running it, with the milestone it is on.
2. **Not started**: no repo counts for it.
3. **Merged elsewhere**: it is merged elsewhere in a repo.
4. **Reached base**: it has reached the base in every repo that counts.
5. **Folded**: it has reached the base or is folded in every repo that counts.
6. **In review**: it is built and has an open PR.
7. **Built**: it is built.
8. **Started**: otherwise.

A child has reached the base when its state is Reached base. For each such child whose `## Children` line names an issue, close it with `gh issue close <N> -R owner/repo --reason completed --comment "<PR URLs>"` when `gh issue view <N> -R owner/repo --json state --jq .state` reads `OPEN`.

For each child, when its open PR's base or its `gh-merge-base` names the branch of a child that has reached the base or is folded in that repo, retarget it to its parent branch without asking: `gh pr edit <url> --base <parent branch>`, and `git config branch.<branch>.gh-merge-base <parent branch>` when the local branch exists.

A child is runnable when it is not built, not merged elsewhere, every child its `## Children` line names after `after` is built, and its stack parent in each repo it changes is built.

### Progress

The Progress block is the generated text in `roadmap.md`'s `## Progress` section, between the `<!-- graft-progress:start -->` and `<!-- graft-progress:end -->` lines. Rewrite everything between those lines each time you find Status, when a child is picked, when a milestone is committed, when a PR is raised or pushed, and when this run records a checked commit or `no PR`:

- A line `Updated <date> by /graft:orchestrate`, with the date from `date '+%Y-%m-%d %H:%M'`, followed by ` (pacing: <answer>; ran: <child>, <child>)` once this run has `### Child loop`'s pacing answer, `ran` naming each child this loop has picked. The first rewrite of a new run drops them.
- A table with one row per child in run order and the columns Child, Branch, Stacked on, PR, Milestones, Checked commit and State:
  - **Stacked on**: the stack parent, or the base when there is none.
  - **PR**: the PR's URL, `no PR` when recorded, else empty.
  - **Milestones**: `<marked> of <total>`, counting headings marked ` (done <short sha>)` or ` (retired)`, and for the running child each milestone committed this run.
  - **Checked commit**: the short sha of the branch tip that passed Final checks.
  - **State**: the child's state as `### Status` finds it, the running child's as `Running (<milestone heading>)`.
  - In workspace mode, Stacked on, PR and Checked commit hold `<repo>: <value>` per repo, comma-separated.
- Keep each child's Checked commit, and a PR cell reading `no PR`, as the block holds them, unless this run records new ones.

When `roadmap.md`'s front matter records `issue: owner/repo#N`, mirror each rewrite into the parent issue:

- Straight before each write, read the body with `gh issue view <N> -R owner/repo --json body --jq .body`.
- When the body holds exactly one `<!-- graft-roadmap:start -->` line and one `<!-- graft-roadmap:end -->` line, in that order, replace the progress block between them (a `<!-- graft-progress:start -->` line to a `<!-- graft-progress:end -->` line) with the new one, or append it at the end of that section when it has none. Keep the rest of the body as it is. Otherwise skip the mirror and report it.
- Write the body to a new file outside the repo, send a `graft:publish-reader` with its absolute path, and only once it reports the file read in full with no findings run `gh issue edit <N> -R owner/repo --body-file <file>`.
- When the reader has findings or a `gh` command fails, skip that mirror and report it.

### Merges

Base sync, catch-up, the merge-up pass and fix routing change roadmap branches only with merge commits (`git merge --no-ff <ref>`) and new commits, never a rebase or force-push. Catch-up and the merge-up pass merge nothing into a branch whose parent branch is the base; that is left to base sync.

- **Clean tree**: a repo's main tree is clean when `git status --porcelain --untracked-files=all` lists nothing outside `.claude/graft/`, `.claude/plans/` and the paths yolo's `## Start` kept.
- **Where**: a merge or fix whose target branch is checked out in the repo's main tree happens there, when the tree is clean; otherwise stop and report. This includes a fix that stays with the running child, made in the current checkout. Every other merge and routed fix happens in one temporary `git worktree` per repo, kept for the run. Switch it to each branch in turn, creating the local branch from `origin/<branch>` when it is missing, set it up as `## Final checks` sets up its rerun, and run `git switch --detach` in it after each merge or fix sequence. Remove it with `git worktree remove --force` after the merge-up pass, or when the run stops before it.
- **Checks**: before each merge, note the receiving branch's tip. After it, run the repo's checks, as `## Final checks` finds them, on the receiving branch. A failure is pre-existing when the same check fails the same way with the worktree detached at the noted tip (`git switch --detach <tip>`). A pre-existing failure goes to Report and does not stop the merges. A branch's checks pass when nothing fails but pre-existing failures.
- **Conflicts**: follow each repo's instructions for conflicts and generated files, and the receiving child's `## Merge notes` for a conflict it names.
- **Fixes**: a conflict in test files, a conflict you cannot resolve with confidence, or a failure the merge caused goes to a `graft:worker`, which fixes it on the first branch in the chain that needs the change. When that is a lower branch, first undo the merge (`git merge --abort`, or reset the branch to the noted tip when the merge was committed), then switch to the lower branch, fix it there, and redo the merges from that branch up. A `graft:reviewer` checks the fix before it is committed, in the repo's commit style. Give each merge up to three fix attempts, a fix the reviewer rejects counting as one; after that, the branch cannot be fixed.
- **Cannot be fixed**: when a branch cannot be fixed, undo the merge as above. Merge nothing into the branches above it, and report it.

### Base sync

At the start of a roadmap run, for each repo, the chain's bottom child is the first child in run order for which the repo counts, that has no stack parent there, has not reached the base, and is not folded or merged elsewhere. When `git rev-list --count <branch tip>..origin/<base>` is above 0, ask whether to merge `origin/<base>` into it. On yes, merge it as `### Merges` says. When it cannot be fixed, stop.

After any base-sync merge, find Status again before `### Pick a child`.

### In-flight roadmaps

A `roadmap.md` with no generated progress block is migrated once:

- For each started child (a repo counts for it), propose as done each milestone whose commits the branch holds.
- In every child, started or not, a milestone that only raises a PR, pushes, merges up the stack, or merges a newer base is retired, whether or not its effect exists. Its outstanding effect passes to the merge-up pass and base sync.
- Ask once, listing the milestones proposed as done in each started child and those retired in every child, recommending them as proposed.
- Append ` (done <short sha>)` to each confirmed milestone's heading, with the short sha of its last commit on the branch, and ` (retired)` to each retired one's.
- Move hand-written content under `roadmap.md`'s `## Progress` to a `## Run notes` section after it, adding `## Progress` after `## Children` when it is missing. Then put the empty generated block in `## Progress`: a `<!-- graft-progress:start -->` line followed by a `<!-- graft-progress:end -->` line.

### Child loop

Unless the arguments name a child (`<roadmap>/<child>`), before `### Pick a child` asks, when a child is runnable, ask how to move between children: **Ask at each checkpoint**, **Continue automatically**, or **Agent decides batch sizes** (you stop at natural checkpoints, such as before a child with person-only Manual checks, or after a group of children worth testing together). After compaction, read the answer and the children this loop already ran from the Progress block's `Updated` line instead of asking again. Then run children in turn:

- The first child is the one `### Pick a child` picks, or the child the arguments name. Each later one is the first runnable child in run order, unless this loop already ran it.
- Each child runs as `### Run a child` says, from `## Find the work`'s plan checks through `## Raise a PR`, with fresh state: its own ranges, Manual check mode and screenshot run.
- At a checkpoint, show the Progress table and ask **Continue** with the next runnable child, or **Stop**. Under Ask at each checkpoint, the end of every child's run is a checkpoint.
- A stop, **Stop**, the end of a child the arguments name, or no later child to run ends the loop. Then run `### Every child built` when it applies, and go to `## Report`.

Report is one for the whole run:

- A section per child run, with `## Report`'s items for that child.
- When the first runnable child is one this loop already ran, why it is not built.
- The Progress table.
- When every child is built, the merge order: a child's cross-repo `after` prerequisites merge before it, and within a repo the stack merges bottom up. Merge each PR with a merge commit, deleting its branch (`gh pr merge <url> --merge --delete-branch`) so GitHub retargets the next PR. Repeat Status's note for each repo that disallows merge commits.
- The next step, while a child has not reached the base: `/graft:orchestrate <roadmap>`.

### Pick a child

When the work is a roadmap and not every child has reached the base, show each child's state with its stack parents and PR URLs, and:

- For a merged-elsewhere child, name its PRs and the way out: revise the roadmap with `/graft:roadmap <roadmap>`, or retarget each PR to its recorded base and merge it there.
- For each other child that is not runnable and not built, name the unbuilt children it waits on, among its `after` children and stack parents.
- Ask which runnable child to run (routine), recommending the first runnable in run order, with **Stop**. With none runnable, the loop does not start.

The picked child is then the work, from `## Find the work`'s plan checks on. When the work is a child that is not runnable, say its state and what it waits on, and stop.

### Run a child

A child runs as a plan through the rest of this file, changed only as this list says:

- Its repos are those it changes, less each repo where it has reached the base or is folded: that repo gets no commits, push or PR. When a milestone needs to change it, stop and name `/graft:roadmap <roadmap>` to plan a fix child. A counted repo this child does not record uses the base Status found for it.
- Before `## Branch` switches a repo to the branch, stop when any of the child's repos is not clean as `### Merges` says.
- When a repo counts for the child and it has unmarked milestones, ask (routine) which of them it already holds, recommending those whose commits the branch has. Execute skips those and each milestone marked ` (done <short sha>)` or ` (retired)`.
- Once `## Branch` has run, after any commit yolo's `## Start` makes then and before `## Before shots` and the first milestone, run `### Catch-up`.
- When every milestone is marked, the child runs the push-and-recheck step in place of `## Execute` and `## Clean up`, and `## Before shots` only starts the run, with no before shots: run `## Final checks`, then `## Agent checks` with the plan's Manual checks sorted as `## Execute` sorts them, and once they have settled as the marks bullet below says, push each repo's branch with `git push origin <branch>` and record its tip as the child's checked commit in the Progress block. Then go through `## Screenshots` and `## Raise a PR`.
- In each repo, the commit Execute started from is its start as `### Status` finds it. Find it again after every catch-up, and leave the commits it holds out of the Clean up range and the Final checks rerun. Each pass reviews this child's own commits since the previous pass end that the parent branch's tip (the base ref when the parent branch is the base) does not hold, `git log --no-merges <previous pass end>..HEAD ^<parent tip>`, with the diff of each, plus `git show --remerge-diff <merge>` for each catch-up merge since the previous pass end that had conflicts.
- Each fix that `### Each pass`, `## Final checks`, `## Agent checks` or a pause-mode failed check calls for goes through `### Fix routing` before a worker makes it here. A routed fix, reviewed there, gets no further pass in this child. The ranges `## Final checks` and `## Agent checks` review from the commit before a fix cover only fixes committed on this child's branch.
- Each time `## Final checks` passes after the final pass and `## Agent checks`, when it runs, has settled with no check failing but those the user chose **Go on** for, append ` (done <short sha>)` to each unmarked milestone heading in the child's plan, with the short sha of the commit that completed it, and record each repo's branch tip as the child's checked commit in the Progress block.
- `## Before shots`, `## Screenshots` and `## Raise a PR` run as when `pr.mode` is `auto`, whatever it says. A new PR's base is the parent branch `## Branch` saved, and the pr worker's Context names the stack parent's PR in that repo, for the body to name. When the user says not to raise a PR, or the child's PR cell in the Progress block reads `no PR`, raise none, push each repo's branch with `git push origin <branch>`, and record `no PR` in that cell.
- When an agent check needs a built cross-repo prerequisite running, check that repo out in a temporary `git worktree`, set up as `## Final checks` sets up its rerun, at the branch tip of the first active child reached from the prerequisite by following folded-into links, or `origin/<base>` once that chain has reached the base. Say so in the worker's brief and Report, and remove the worktree after. A check that needs a deployment is person-only.
- At the end of each child's run, **Stop** included, run `### Merge-up pass`, then find Status again.

### Catch-up

In each of the child's repos, walk the chain from the lowest branch that does not contain its parent branch's tip (`git merge-base --is-ancestor <parent branch tip> <branch>` fails) up to this child, merging each branch's parent branch into it as `### Merges` says. Catch-up pushes nothing; the merge-up pass pushes the branches below this child. When a branch cannot be fixed, stop.

### Merge-up pass

In each repo with a chain, start at the lowest branch that holds commits the branch above it lacks, or commits `origin/<branch>` lacks, and go up through the top of the chain (the last child in run order that changes the repo and has a branch there):

- When the pass reaches the running child's branch, with the branches below it pushed and their checked commits written, judge whether the running child is built as `### Status` does. When it is not, the pass ends below it.
- Before merging into a branch, and again before pushing it, read its PR state as `### Status` reads it. When its child has now reached the base or is folded, merge and push nothing to it, and retarget the child above as Status does.
- Merge each branch's parent branch into it, when it lacks the parent's tip, as `### Merges` says.
- Push each branch with commits `origin/<branch>` lacks, with `git push origin <branch>`, once its checks pass, bottom up. Above the running child, push a branch only when `origin/<branch>` exists and the commits it holds that `origin/<branch>` and its parent branch both lack (`git rev-list <branch> ^origin/<branch> ^<parent branch>`) are all this pass's merges and fixes. When its child has every milestone marked, record the pushed tip as its checked commit in the Progress block.
- When a branch cannot be fixed, was found unfixable earlier in the run, or holds commits `origin/<branch>` lacks and is not pushed (other than one whose child has now reached the base or is folded), the pass stops there, after any merge into it, and pushes nothing above it.

Report each branch the pass merged into, pushed or stopped at, with its checks. A child left unbuilt only by an unpushed merge or a stale checked commit gets the push-and-recheck step when it next runs.

### Fix routing

Applies to the fixes `### Run a child` sends here, and to unmerged work `### Status` names, which is routed each time Status is found, before the next child is taken. After routing unmerged work, find Status again.

- **Owner**: run `git blame` on the lines the cause lies in. The owner is the child in the repo's chain, up to this one, whose own range holds the commit blame names.
- **Stays**: the fix stays with this child when the owner is this child, or the commit is base code: outside every active child's own range, or from a child that has reached the base (an ancestor of its merged PR's `headRefOid`, which holds after a squash merge too).
- **Ask**: when the lines span several children or no owner shows, ask which child takes the fix, offering each candidate and this child.
- **Owner merged**: before making the fix, read the owner's PR state again as `### Status` reads it. When its PR has merged since, the fix stays with this child.
- **Making it**: on the owner's branch, where `### Merges` says, a `graft:worker` makes the fix, the owner's repo checks pass on it (with the `### Merges` pre-existing rule), and a `graft:reviewer` checks it before it is committed there, in the repo's commit style. Give each routed fix up to three attempts, a fix the reviewer rejects counting as one; after that, ask the user: **Go on** without it, or **Stop**. Make every fix routed in one review pass, or from one check run, before one `### Catch-up`.
- **Unmerged work**: its owner is the child the merged child folded into, else the next active child above it in the repo's chain; ask when there is none. Apply each commit to the owner's branch with `git cherry-pick -x --no-commit <sha>` in place of the worker's fix, and once the checks and reviewer pass, commit it with `git commit --no-edit`.
- **Record**: under a `## Run fixes` section of the owner's plan, added before its Graft footer when missing, append `- <date>: <subject> (<short sha>)`, or `- <date>: declined <short sha> from <child>` for unmerged work the user chose **Go on** for. Add a Report line naming the owner, the fix and its commit, or the declined commit.

### Every child built

When the loop ends, or does not start, with every child built and some child not reached the base, ask (routine) whether to run the parent's `## End-to-end checks` on each repo's stack tip, recommending yes. Run them as `### Every child merged` step 1 runs them, with each repo at its stack tip in place of `origin/<base>`: the branch tip of the last child in run order that changes the repo and has neither reached the base nor folded there, else `origin/<base>`. Report each repo's commit checked and each check's result. On a failure, name `/graft:roadmap <roadmap>` to revise the child that owns the cause.

### Every child merged

When the work is a roadmap and every child has reached the base:

1. In each repo the children list and each repo Status counted for any child, run `git fetch origin <base>`, the default branch included. Run the parent's `## End-to-end checks` with each repo at `origin/<base>`, in a temporary `git worktree` per repo set up as `## Final checks` sets up its rerun, then remove the worktrees. Automated checks run through one `graft:worker` briefed as `## Agent checks` briefs. Ask the Manual checks as pause mode asks.
2. Report each repo's commit checked and each check's result. On a failure, stop and name `/graft:roadmap <roadmap>` to plan a fix child.
3. Once they pass, close the parent's `issue:` and each issue its `## References` resolves, as `### Status` closes a child's issue, with the checked commits as the comment.
4. Follow `orchestrate.finishedPlan` for the roadmap's folder as `## Finish the plan` does for a plan file, with the folder in place of the file. `archive` moves it to `~/.my-graft/.claude/graft/plans/<repo>/<roadmap>/`, following `## My Graft ignore probe` with the fallback `~/.my-graft/.claude/plans/<repo>/<roadmap>/`, and using `<roadmap>-2`, `<roadmap>-3` and so on when the target exists.
5. Go to `## Report`; `## Branch` and the steps after it do not run.

## Branch

Find the default branch with `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`. If `gh` is unavailable or fails, use `git symbolic-ref refs/remotes/origin/HEAD | sed 's@^refs/remotes/origin/@@'`. The base is the repo's recorded base (`; base <branch>` on its `## Repos` line, else `base:` in the plan's front matter), else the default branch. The base ref is `origin/<base>` for a recorded base, else the default branch.

With a recorded base, run `git fetch origin <base>` first.

A roadmap child (`## Roadmap`) uses its branch, with its parent branch and start as `### Status` finds them.

- First, for each branch in its chain, from the lowest whose child has not reached the base up to its own, run `git fetch origin <branch>` when `git ls-remote origin refs/heads/<branch>` lists it. Where a local branch exists too, fast-forward it to `origin/<branch>` when `git merge-base --is-ancestor <branch> origin/<branch>` succeeds (`git merge --ff-only origin/<branch>` on the checked-out branch, else `git branch -f <branch> origin/<branch>`), and stop, naming the branch, when neither that nor `git merge-base --is-ancestor origin/<branch> <branch>` succeeds (they have diverged).
- When the branch exists locally, switch to it. Else, when `origin` has it, switch to it. Else create it from the parent branch's tip, or the base ref when the parent branch is the base, with `git switch -c <branch> --no-track <tip or base ref>`.
- When `git config branch.<branch>.gh-merge-base` does not name the parent branch, set it with `git config branch.<branch>.gh-merge-base <parent branch>`. When the branch has an open PR whose base is not the parent branch, run `gh pr edit <url> --base <parent branch>`.

Otherwise, on the default branch or the base, create a feature branch with `git switch -c <branch> --no-track <base ref>`; never commit on the base. On any other branch, stay on it, except that with a recorded base, when `git merge-base --is-ancestor <base ref> HEAD` fails, ask whether to **Stay and save the base** (Recommended), **Create a feature branch from the base ref**, or **Stay without saving the base**.

For a branch other than a roadmap child's, with a recorded base, unless the user chose to stay without saving it, when the branch created, switched to or kept has no saved base (`git config branch.<branch>.gh-merge-base` exits 1 with no output), save it with `git config branch.<branch>.gh-merge-base <base>`.

When there are issues (the plan's `## References` issue lines and those settled in `## Find the work`), save them on the branch.

Check the commit style once: read the last 10 commit subjects on the base ref (`git log -10 --format=%s <base ref>`). If most start with a conventional-commit prefix (`fix(scope): …`, `feat(scope): …`, `chore: …`), every commit uses one, with a type and scope the repo already uses. Otherwise write a plain imperative subject with no prefix.

## Before shots

When `pr.mode` is `auto`, once `## Branch` has run and before the first worker starts, start a run as common.md's **Run state** says, then decide whether to run common.md's before-shot step: the plan's `## Screenshots` section decides where it says; otherwise run it when the work fixes a UI. Run it for the repos you expect the work to change visibly, with the per-repo steps its **Workspace mode** paragraph names. A repo added later gets no before shots. Write to the run's subfolder whether the before-shot step ran.

## Execute

- When `orchestrate.agentDoesManualChecks` is `true`, sort each milestone's Manual checks before the first worker starts, by the rule in that setting's row: agent-runnable checks run in `## Agent checks`, and the rest are person-only. From here on, a milestone's Manual checks are its person-only ones.
- When the plan has Manual checks, settle the Manual check mode before the first worker starts, from the first source that gives one: `orchestrate.manualChecks` (`pause` or `defer`), a `## Decisions` entry for the mode, or a question to the user: **Pause** after each milestone with Manual checks, or **Defer** them to Report. A plan without Manual checks has no mode.
- Use `graft:worker` agents on Opus for all implementation. Each brief is self-contained: the goal, the files, the decisions already made, and how to verify.
- When a milestone's verification is split into **Automated** and **Manual**, its brief and its commit use only the Automated checks. Verification without the split is used as written.
- Run workers in parallel only when their work is independent and touches different files. Each parallel brief limits its checks to the worker's own files (narrow tests, lint on those files) and leaves whole-project checks (typecheck, build) to Final checks.

### Commit and review

A risky change is one that changes a contract, a schema, stored data, security, or existing code with callers outside the plan. A later milestone using code an earlier one added does not make that code risky by itself. The same test decides when to review and which reviewers run.

- Commit each milestone once its worker reports it verified, before any review, in the repo's commit style, staging only that milestone's files.
- After each commit, decide whether to review now or go on. Go on while the unreviewed commits are small. Review when the unreviewed change is substantial, or before starting a milestone that builds on an unreviewed risky change.
- Once `## Clean up` has run, review the commits not yet reviewed, including any clean-up commit, in a final pass, so every milestone commit, every earlier pass's fixes and any clean-up commit are reviewed once. When there is a clean-up commit, the final pass's brief names its intent (comment and doc edits that remove or reword without changing behaviour or required content) and gives reviewers its own diff, so they can check what it removed. On completion, run a review and an adversarial review over the changes, unless every part has already had both.
- A pass and its fixes finish before the next milestone starts, and no pass starts while any worker is running.
- In pause mode, once a milestone with Manual checks is committed and any pass you run over it now has finished, ask with `AskUserQuestion`, listing its Manual checks: **Checks passed**, **A check failed**, or **Stop**. For the last milestone that changes files, run a pass over the commits not yet reviewed before this pause; `## Clean up` and the final pass follow it. Send a failed check, with what the user said about it, to a worker, commit the fix separately in the repo's commit style, then ask again. When the fix is risky by the test above, run a pass over it as `### Each pass` describes; otherwise check it yourself. When Final checks have already run, run them again before pushing or going on. Stop goes to Report, with the remaining milestones listed as undone. A milestone with Manual checks never runs in parallel with a later one, and no later milestone starts while its pause is pending.

### Each pass

- Review from the commit the previous pass ended at (for the first pass, the commit Execute started from) to HEAD. The intent is the milestones the range covers and the findings each fix commit addresses. Fix commits from the final pass get no further pass; check them yourself.
- Run a `graft:reviewer` agent on every pass, and a `graft:adversarial-reviewer` agent in parallel when the range holds a risky change, each on the reviewer model. Give every reviewer the same brief: the range and what it is meant to do.
- Wait for every reviewer in the pass to report, then weigh the reports, decide which findings to act on, and send fixes to a worker. When both reviewers ran, a finding both raise carries more weight; a finding from either still needs its failure path to hold up. Commit fixes separately, in the repo's commit style.

## Clean up

- Once every milestone except a PR milestone is committed and no worker or pause is pending, run a `graft:comment-editor` agent and a `graft:docs-editor` agent in parallel, each briefed with the range from the commit Execute started from to HEAD.
- Check their reports, then commit.

## Final checks

- Run the repo's checks (tests, typecheck, lint, build, whichever exist) on the whole branch. When the repo has none, note it in Report.
- Report or ask (routine) about a check the environment cannot run (no database, credentials or network), recommending report. Never send it to a worker to fix.
- For every other failure, rerun the failing check at the commit Execute started from, in a temporary `git worktree` set up like the main tree (dependencies installed, same setup), then remove the worktree. The cause predates this run only when that rerun fails the same way (same test, same error). Otherwise, including when the worktree cannot run the check, the cause is the branch's.
- When the cause predates this run, look for an open PR or a newer commit on the base ref that fixes it. When there is one, ask the user whether to rely on it or fix it here. To rely on it, record the failure and the PR or commit in Report and go on.
- Send every failure you do not rely on an upstream fix for to a worker, and commit the fix in the repo's commit style.
- When the fix is risky by `### Commit and review`'s test, run a pass as `### Each pass` describes, from the commit before this fix to HEAD, with the failing check as its intent; otherwise check the fix yourself. That pass's fixes get no further pass.
- Then run the checks again. Ask the user about any fixed failure that still fails.
- After the checks, `git status --porcelain` is empty. Report or ask (routine) about anything it lists, recommending report and leaving the files as they are.

## Agent checks

Run this step when `## Execute` sorted any check as agent-runnable. A PR milestone's agent-runnable checks run once `## Raise a PR` has raised the PR; the rest run here.

- Send one `graft:worker` with every agent-runnable check and its milestone. Its brief: run each check on the branch as committed and report pass or fail with what it observed; report any check it cannot run as person-only; stop every process it starts; leave the tree as it found it; never commit.
- Send each failing check, with what the worker observed, to a fix worker, and commit the fix in the repo's commit style. Run a pass over the fixes as `### Each pass` describes, from the commit before the first fix to HEAD, with the failing checks as its intent. That pass's fixes get no further pass. Then run `## Final checks` and every agent check again.
- Give each check up to three fix attempts. When it still fails, ask the user: **Go on** with it failing, or **Stop**. Stop goes to Report.
- A check the worker reports as person-only goes to Report as deferred, whatever the mode.
- Run this step again before pushing or going on after any later fix commit, such as a pause fix or a fix pushed to the PR's branch.
- Once the PR is raised, push this step's fix commits to the PR's branch. When the checks still failing then differ from those the PR body flags, edit the body with `gh pr edit --body` to flag exactly those.
- After the checks, `git status --porcelain` is empty. Report or ask (routine) about anything it lists, recommending report and leaving the files as they are.

## Screenshots

When `pr.mode` is `auto`, settle which repos `## Raise a PR` sends a pr worker for, then run common.md's after-shot step once, covering those repos, with the per-repo steps its **Workspace mode** paragraph names, in the run `current` names. Read from that subfolder whether the before-shot step ran; when it did not, the step has no before shots. Clean up the images when its **Clean-up** says.

## Raise a PR

When the plan or the user asks for a PR, or `pr.mode` is `auto`, raise it after Screenshots, not during Execute. In auto mode:

- Raise none when the user says not to raise a PR.
- Give a repo with no GitHub remote (`gh repo view --json url` reports that none of its remotes point to a GitHub host) no PR and a Report line instead of a question. Any other failure of it goes to common.md's `## Command failures`.
- When no PR was asked for and `gh pr view` shows a PR for the branch, decide whether to only push the new commits with `git push`, leaving the PR's title, body and images as they are, or to send the pr worker as below. Push only when no agent check is still failing and the body names each issue from this run; ask the user when it is unclear. After a push, put the PR in the state the **Arguments** below name, if any, with `gh pr ready` or `gh pr ready --undo`.

Send a `graft:worker` to read `${CLAUDE_SKILL_DIR}/../pr/SKILL.md` and follow it, with its common.md at `${CLAUDE_SKILL_DIR}/../common.md`.

- **Arguments**: the plan's PR request and the user's. The user's wins where they differ. With approved screenshots, add common.md's **Attach request**. On an attach failure, follow common.md's **Attach failure**.
- **Context**: the plan file or the work you were given, the motivation from this conversation, each issue from this run with its Resolves or Related split, the effective `pr.state` as the state to use when no argument names one, and each agent check still failing, for the PR body to flag. The brief marks these as orchestrate's context, not arguments.
- **Questions**: the worker answers routine questions as common.md's `## Ask the user` describes. Where it would ask the user, it stops and reports the question. Ask the user, then send the worker again.

In pause mode, a PR milestone's Manual checks pause as `### Commit and review` describes once the PR is raised, before `## Finish the plan`. Fix commits are pushed to the PR's branch.

After any fix commit is pushed to the PR's branch, follow common.md's **Stale images**.

If no PR is raised, say why in Report.

## Ask, do not guess

Ask the user when something is ambiguous, needs more than a straightforward decision, or could materially change functionality or the intended outcome.

## Finish the plan

Run this step only when the work is a plan file with the Graft footer, not a roadmap (`roadmap.md`) or a roadmap child (`## Roadmap`), and every milestone is done, including the PR when one was asked for and each PR `## Raise a PR` sends a pr worker for in auto mode.

Run `git -C <plan's directory> ls-files --error-unmatch <plan's absolute path>`. Go on only when it fails with `did not match any file(s) known to git` and the plan is not in a subfolder of `~/.my-graft/.claude/graft/plans/` or `~/.my-graft/.claude/plans/`; otherwise leave the plan in place.

Follow `orchestrate.finishedPlan`:

- `archive`: move the plan to `~/.my-graft/.claude/graft/plans/<repo>/<plan>.md`, creating the folder. Follow `## My Graft ignore probe`, falling back to `~/.my-graft/.claude/plans/<repo>/<plan>.md`. `<repo>` follows common.md's **Repo name**, with the directory `## Start` found as the root. `<plan>` is the plan's file name without `.md`. When the target exists, use `<plan>-2.md`, `<plan>-3.md` and so on; never overwrite.
- `delete`: delete the plan file.
- Otherwise, leave the plan in place.

## Report

- The branch, its commits, and the PR URL when one was raised.
- The commit ranges reviewed, and which reviewers ran on each.
- Each final check command and its result, quoting the output of any failure.
- Review findings acted on, and those dismissed with the reason.
- In defer mode, each milestone's Manual checks. In pause mode, each pause's result.
- Apart from those, each agent-run check with its result and the commit it ran on, and each check the agent-checks worker reported as person-only.
- Items the cleanup agents flagged for a decision.
- Existing branch description lines this run kept but did not decide.
- Each screenshot attached, with its PR and final path.
- The commit the before shots show, per repo, and each image dropped.
- When `## Finish the plan` or `### Every child merged` step 4 ran, where the plan or roadmap folder went: left in place, archived to `<path>`, deleted, or not moved or deleted and why.
- Anything left undone.
