## Roadmap

Orchestrate's `SKILL.md` reads this file when the work is a `roadmap.md` (a roadmap) or a plan beside one that its `## Children` lists (a child). A `##` section named here without an owner, other than a plan's own sections, is in orchestrate's `SKILL.md`.

A roadmap's children are the plans its `## Children` lists, in run order. A child given directly is one the arguments name as `<roadmap>/<child>` or as a path to its plan. A child's branch is `<roadmap>/<child>`. After compaction, rebuild the run's state from Status and the Progress block.

### Status

Once `## Find the work`'s checks pass, find each child's state from git, `gh` and the plan files, in every repo under the root in workspace mode, else in the repo. Each time you find Status, run every `gh pr list`, `git ls-remote` and `git fetch` below again for every child; never reuse an earlier read.

- Stop when `git -C <roadmap folder's absolute path> ls-files .` lists a file, saying the roadmap folder must be ignored or outside a repo. When it fails with `not a git repository`, the folder is untracked.
- Name each plan in the folder, other than `roadmap.md`, that `## Children` does not list, as not a child.
- Find each repo's base and base ref, and fetch a recorded base, as `## Branch` does, from the children that record the repo.
- Report each repo with no GitHub remote (as `## Raise a PR` detects it); it never counts.
- When `gh repo view --json mergeCommitAllowed --jq .mergeCommitAllowed` reads `false`, note that stacked merges in that repo will need rebases.
- For each child, read `gh pr list --head <branch> --state all --limit 100 --json state,baseRefName,headRefOid,url,headRepositoryOwner`, dropping entries from other owners as pr's `## Preconditions` filters them, and run `git fetch origin <branch>` when `git ls-remote origin refs/heads/<branch>` lists it.
- A branch's tip is the local branch when `git branch --list <branch>` lists it, else `origin/<branch>`.
- When a `gh` command here fails, stop and report it; never read a failure as no PR.
- Before finding built state, migrate a `roadmap.md` with no `<!-- graft-progress:start -->` line as `### In-flight roadmaps` says.

Then, taking the children in run order, find the following for each repo a child changes: the repos its `## Repos` lists (the repo, for a child without one) and each repo that counts for it. A child's checked commit for a repo is the one the Progress block records.

- **Chain**: the children that change the repo and have neither reached the base nor folded there, in run order.
- **Stack parent**: the last chain child before it in run order. Never write it into plans.
- **Parent branch**: the stack parent's branch when the repo counts for the stack parent, else the base.
- **Start**: the parent branch's tip, or `git merge-base <base ref> <branch tip>` when the parent branch is the base.
- **Counts**: the repo counts for the child when it has a PR from the branch, or the local branch or `origin/<branch>` has commits beyond its start (`git rev-list --count <start>..<ref>` above 0). Judge the predicates below only in repos that count for the child.
- **Own range**: `<start>..<branch tip>`.
- **Folded**: a PR from the branch merged into the branch of an earlier child in run order that changes the repo; the child folded into that one.
- **Reached the base**: a PR from the branch has state `MERGED` and the base as its `baseRefName`; or, with no PR from the branch, its checked commit is an ancestor of `origin/<base>` (`git merge-base --is-ancestor`); or it folded into a child that has reached the base.
- **Merged elsewhere**: a PR from the branch merged into a branch that is neither the base nor an earlier child's branch.
- **Active**: it has not reached the base, is not folded and is not merged elsewhere.
- **Unmerged work**: for a merged PR, each commit `git rev-list --no-merges <ref> ^<headRefOid> ^origin/<base>` lists for the local branch and `origin/<branch>`, whichever exist, that its owner (as `### Fix routing` finds it) does not hold and no child's `## Run fixes` records as declined. The owner holds a commit that is an ancestor of the owner's branch tip (`git merge-base --is-ancestor`) or that `git log --format=%H --grep "cherry picked from commit <sha>" <owner tip>` prints. Name each one.
- **Built**: it has reached the base or is folded, or all of these hold:
  - Every milestone heading in its plan is marked: it ends with ` (done <short sha>)` or ` (retired)`.
  - It has a checked commit, and the checked commit resolves (`git rev-parse`) to the same commit as `origin/<branch>` and, when it exists, the local branch.
  - A PR from the branch exists, open or merged, or the Progress block's PR column reads `no PR` for the child.
  - When it has an open PR, the checked commit is the PR's `headRefOid`.
  - With a stack parent, the stack parent is built and, when the repo counts for it, the branch contains its checked commit (`git merge-base --is-ancestor`).

A child is built when a repo counts for it and it is built in each repo that counts. Its state is the first that holds:

1. **Running**: this run is running it, with the milestone it is on.
2. **Not started**: no repo counts for it.
3. **Merged elsewhere**: it is merged elsewhere in a repo.
4. **Reached base**: it has reached the base in every repo that counts.
5. **Folded**: it has reached the base or is folded in every repo that counts.
6. **In review**: it is built and has an open PR.
7. **Built**: it is built.
8. **Started**: otherwise.

A child has reached the base when its state is Reached base. When such a child's `## Children` line names an issue and `gh issue view <N> -R owner/repo --json state --jq .state` reads `OPEN`, close it with `gh issue close <N> -R owner/repo --reason completed --comment "<PR URLs>"`.

When a child's open PR's base or its `gh-merge-base` names the branch of a child that has reached the base or is folded in that repo, retarget it to its parent branch without asking: `gh pr edit <url> --base <parent branch>`, and `git config branch.<branch>.gh-merge-base <parent branch>` when the local branch exists.

A child is runnable when it is not built, not merged elsewhere, every child its `## Children` line names after `after` is built, and its stack parent in each repo it changes is built.

### Progress

The Progress block is the generated text in `roadmap.md`'s `## Progress` section, between the `<!-- graft-progress:start -->` and `<!-- graft-progress:end -->` lines. Rewrite all of it each time you find Status, a child is picked, a milestone is committed, a PR is raised or pushed, or this run records or clears a checked commit or records `no PR`:

- A line `Updated <date> by /graft:orchestrate`, with the date from `date '+%Y-%m-%d %H:%M'`. Once this run has the pacing answer (`### Pick a child`), follow it with ` (pacing: <answer>; ran: <child>, <child>)`, `ran` naming each child this loop has picked. The first rewrite of a new run drops them.
- A table with one row per child in run order and the columns Child, Branch, Stacked on, PR, Milestones, Checked commit and State:
  - **Stacked on**: the stack parent, or the base when there is none.
  - **PR**: the PR's URL, `no PR` when recorded, else empty.
  - **Milestones**: `<marked> of <total>`, counting marked headings and, for the running child, each milestone committed this run.
  - **Checked commit**: the child's checked commit, as a short sha.
  - **State**: the child's state as `### Status` finds it; for the running child, `Running (<milestone heading>)`.
  - In workspace mode, Stacked on, PR and Checked commit hold `<repo>: <value>` per repo, comma-separated.
- Keep each child's Checked commit, and a PR cell reading `no PR`, as the block holds them, unless this run records new ones or clears the checked commit.

When `roadmap.md`'s front matter records `issue: owner/repo#N`, mirror each rewrite into the parent issue:

- Straight before each write, read the body with `gh issue view <N> -R owner/repo --json body --jq .body`.
- Skip that mirror and report it when the body does not hold exactly one `<!-- graft-roadmap:start -->` line and one `<!-- graft-roadmap:end -->` line, in that order, when the `graft:publish-reader` below has findings, or when a `gh` command fails.
- Between its `<!-- graft-roadmap:start -->` and `<!-- graft-roadmap:end -->` lines, replace the progress block (a `<!-- graft-progress:start -->` line to a `<!-- graft-progress:end -->` line) with the new one, or append the new one at the end of that section when it has none. Keep the rest of the body as it is.
- Write the body to a new file outside the repo and send a `graft:publish-reader` with its absolute path. Only once it reports the file read in full with no findings, run `gh issue edit <N> -R owner/repo --body-file <file>`.

### In-flight roadmaps

Migrate a `roadmap.md` with no progress block once:

- For each child a repo counts for, propose as done each milestone whose commits the branch holds.
- In every child, retire each milestone that only raises a PR, pushes, merges up the stack or merges a newer base, whether or not its effect exists. The merge-up pass and base sync take over any outstanding effect.
- Ask once, listing per child the milestones proposed as done and those retired, recommending them as proposed.
- Append ` (done <short sha>)` to each confirmed milestone's heading, with the short sha of its last commit on the branch, and ` (retired)` to each retired one's.
- Move hand-written content under `## Progress` to a `## Run notes` section after it, adding `## Progress` after `## Children` when it is missing. Then put the empty block in `## Progress`: a `<!-- graft-progress:start -->` line followed by a `<!-- graft-progress:end -->` line.

### Merges

Base sync, catch-up, the merge-up pass and fix routing change roadmap branches only with merge commits (`git merge --no-ff <ref>`) and new commits, never a rebase or force-push. Catch-up and the merge-up pass merge nothing into a branch whose parent branch is the base; base sync does that.

- **Clean tree**: a repo's main tree is clean when `git status --porcelain --untracked-files=all` lists nothing outside `.claude/graft/`, `.claude/plans/` and the paths yolo's `## Start` kept.
- **Where**: a merge or fix whose target branch is checked out in the repo's main tree, including a fix that stays with the running child, happens there when the tree is clean; otherwise stop and report. Every other merge and routed fix happens in one temporary `git worktree` per repo, kept for the run. Switch it to each branch in turn, creating the local branch from `origin/<branch>` when it is missing, set it up as `## Final checks` sets up its rerun, and run `git switch --detach` in it after each merge or fix sequence. Remove it with `git worktree remove --force` after the merge-up pass, or when the run stops before it.
- **Checks**: before each merge, note the receiving branch's tip. After it, run the repo's checks, as `## Final checks` finds them, on the receiving branch. A failure is pre-existing when the same check fails the same way with the worktree detached at the noted tip (`git switch --detach <tip>`); it goes to Report and does not stop the merges. A branch's checks pass when nothing fails but pre-existing failures.
- **Conflicts**: follow each repo's instructions for conflicts and generated files, and the receiving child's `## Merge notes` for a conflict it names.
- **Fixes**: a conflict in test files, a conflict you cannot resolve with confidence, or a failure the merge caused goes to a `graft:worker`, which fixes it on the first branch in the chain that needs the change. When that is a lower branch, first undo the merge (`git merge --abort`, or reset the branch to the noted tip when the merge was committed), then fix the lower branch and redo the merges from it up. Review the fix as `### Fix routing` **Review** says before it is committed, in the repo's commit style. Give each merge up to three fix attempts, counted as **Review** says; after that, the branch cannot be fixed.
- **Cannot be fixed**: undo the merge as above, merge nothing into the branches above it, and report it.

### Fix routing

Applies to the fixes `### Run a child` sends here, and to unmerged work, which is routed each time Status is found, before the next child is taken. After routing unmerged work, find Status again.

- **Owner**: run `git blame` on the lines the cause lies in. The owner is the child in the repo's chain, up to this one, whose own range holds the commit blame names.
- **Stays**: the fix stays with this child when the owner is this child, or the commit is base code: outside every active child's own range, or from a child that has reached the base (an ancestor of its merged PR's `headRefOid`).
- **Ask**: when the lines span several children or no owner shows, ask which child takes the fix, offering each candidate and this child.
- **Owner merged**: before making the fix, read the owner's PR state again as `### Status` reads it. When its PR has merged since, the fix stays with this child.
- **Review**: a `graft:reviewer` checks each routed fix, cherry-picked commit and `### Merges` fix before it is committed on its owning branch, and a `graft:adversarial-reviewer` runs beside it when the fix is risky by orchestrate's `### Commit and review` test against the owning child's plan, each on the reviewer model. Weigh the reports as orchestrate's `### Each pass` does. A fix you reject after weighing the reports, or one whose checks fail, counts as an attempt. A revision for a finding you acted on runs the repo's checks again, judged as the fix's checks were, and you check it yourself instead of sending it for review again; a revision you reject, or whose checks fail, counts as an attempt.
- **Making it**: on the owner's branch, where `### Merges` says, a `graft:worker` makes the fix, the repo's checks pass on it as `### Merges` judges them, and it is reviewed as **Review** says before it is committed there, in the repo's commit style. Give each routed fix up to three attempts, counted as **Review** says; after that, ask the user: **Go on** without it, or **Stop**. Make every fix routed from one review pass, or from one check run, before one `### Catch-up`.
- **Unmerged work**: its owner is the first active child reached from the merged child by following folded-into links, else the next active child above it in the repo's chain. With none, or where an item above would keep it with this child or ask, ask the user which child takes it. Apply each commit to the owner's branch with `git cherry-pick -x --no-commit <sha>` in place of the worker's fix, and once the checks and **Review** pass, commit it with `git commit --no-edit`.
- **Record**: under a `## Run fixes` section of the owner's plan, added before its Graft footer when missing, append `- <date>: <subject> (<short sha>)`, or `- <date>: declined <short sha> from <child>` for unmerged work the user chose **Go on** for. Add a Report line naming the owner, the fix and its commit, or the declined commit.

### Base sync

At the start of a roadmap run, in each repo, the bottom child is the first active child in run order that the repo counts for and that has no stack parent there. When `git rev-list --count <branch tip>..origin/<base>` is above 0, ask whether to merge `origin/<base>` into it. On yes, merge it as `### Merges` says; when it cannot be fixed, stop. After any base-sync merge, find Status again before `### Pick a child`.

### Pick a child

When the work is a roadmap and not every child has reached the base, show each child's state with its stack parents and PR URLs, and:

- For a merged-elsewhere child, name its PRs and the way out: revise the roadmap with `/graft:roadmap <roadmap>`, or retarget each PR to its recorded base and merge it there.
- For each other child that is neither runnable nor built, name the unbuilt children it waits on among its `after` children and stack parents.
- When a child is runnable, ask how to move between children (the pacing question): **Ask at each checkpoint**, **Continue automatically**, or **Agent decides batch sizes** (you stop at natural checkpoints, such as before a child with person-only Manual checks, or after a group of children worth testing together). After compaction, read the answer and the children this loop already ran from the Progress block's `Updated` line instead of asking again.
- Ask which runnable child to run (routine), recommending the first runnable in run order, with **Stop**. With none runnable, the loop does not start.

When the work is a child given directly that is not runnable, say its state and what it waits on, and stop.

### Child loop

Run children in turn:

- The first child is the one `### Pick a child` picks, or the child given directly. Each later one is the first runnable child in run order; when this loop already ran it, no later child is left.
- Each child is the work, and runs as `### Run a child` says, from `## Find the work`'s plan checks through `## Raise a PR`, with fresh state: its own ranges and screenshot run.
- At a checkpoint, show the Progress table and ask **Continue** with the next runnable child, or **Stop**. Under **Ask at each checkpoint**, the end of every child's run is a checkpoint.
- A stop, **Stop**, the end of a child given directly, or no later child left ends the loop.

When the loop ends, or does not start, run `### Every child merged` when it applies, else `### Every child built` when it applies, then go to `## Report`. Report is one for the whole run:

- A section per child run, with `## Report`'s items for that child.
- When the first runnable child is one this loop already ran, why it is not built.
- The Progress table.
- When `### Every child merged` step 4 ran, where the roadmap folder went, as `## Report` says for a plan.
- When every child is built, the merge order: a child's cross-repo `after` prerequisites merge before it, and within a repo the stack merges bottom up. Merge each PR with a merge commit, deleting its branch (`gh pr merge <url> --merge --delete-branch`) so GitHub retargets the next PR. Repeat Status's note for each repo that disallows merge commits.
- The next step, while a child has not reached the base: `/graft:orchestrate <roadmap>`.

### Run a child

A child runs as a plan through orchestrate's `SKILL.md`, changed only as this list says:

- Its repos are those it changes, less each repo where it has reached the base or is folded: that repo gets no commits, push or PR, and when a milestone needs to change it, stop and name `/graft:roadmap <roadmap>` to plan a fix child. A repo that counts for the child but that its plan does not record uses the base Status found for it.
- Before `## Branch` switches a repo to the branch, stop when any of the child's repos is not clean (`### Merges`).
- When a repo counts for the child and it has unmarked milestones, ask (routine) which of them it already holds, recommending those whose commits the branch has. Execute skips those and the marked ones.
- Once `## Branch` has run, after any commit yolo's `## Start` makes then and before `## Before shots` and the first milestone, run `### Catch-up`.
- In each repo, the commit Execute started from is the start Status finds. Find it again after every catch-up, and leave the commits it holds out of the Clean up range and the Final checks rerun.
- Each pass reviews this child's own commits since the previous pass end that the parent branch's tip (the base ref when the parent branch is the base) does not hold, `git log --no-merges <previous pass end>..HEAD ^<parent tip>`, with the diff of each, plus `git show --remerge-diff <merge>` for each catch-up merge since the previous pass end that had conflicts.
- Each fix that orchestrate's `### Each pass`, `## Final checks` or `## Agent checks` calls for goes through `### Fix routing` before a worker makes it here. A routed fix gets no further pass in this child. The ranges `## Final checks` and `## Agent checks` review from the commit before a fix cover only fixes committed on this child's branch.
- Each time `## Final checks` passes after the final pass and `## Agent checks`, when it runs, has settled with no check failing but those the user chose **Go on** for, append ` (done <short sha>)` to each unmarked milestone heading, with the short sha of the commit that completed it, and clear the child's checked commit in the Progress block (in workspace mode, the `<repo>: <sha>` entry for each repo `## Raise a PR` will run in).
- When every milestone is marked, the recheck step replaces `## Execute` and `## Clean up`, and `## Before shots` only starts the run, with no before shots. The step runs `## Final checks`, then `## Agent checks` with the plan's Manual checks sorted as `## Execute` sorts them, and once they have settled as the previous item says, clears the checked commit as that item does. Then go through `## Screenshots` and `## Raise a PR`.
- A new PR's base is the parent branch `## Branch` saved, and the pr worker's Context names the stack parent's PR in that repo, for the body to name. When the user says not to raise a PR, or the child's plan says not to and the user does not ask for one, raise none for the repos they name, or for every repo when they name none; any other repo whose PR cell entry reads `no PR` gets none. Push each repo that gets no PR with `git push origin <branch>`, and record `no PR` for it in the PR cell (its `<repo>: no PR` entry in workspace mode).
- Before `## Screenshots`, when a repo's branch has no open or merged PR but has a closed one, ask **Reopen** (Recommended), **Raise a new PR** or **No PR**, unless the PR cell reads `no PR` for that repo, the user said not to raise one for that repo, or the child's plan said not to raise one for that repo and the user did not ask for one. Offer **Reopen** only when `git ls-remote origin refs/heads/<branch>` lists both the closed PR's head and base branches. **Reopen** runs `gh pr reopen <url>`, retargets the PR as `## Branch` does for an open PR, and goes on as with an open PR; when the reopen fails, ask again without **Reopen**. **No PR** gives that repo no PR, as the previous item says; the other repos' PRs go on.
- Record each repo's branch tip as the child's checked commit only once `## Raise a PR` has finished for that repo: the PR is raised or edited, or the push-only path has pushed. With no PR, record it after the push. A PR step that stops or fails leaves the cell empty, so Status's **Built** fails and the child is picked again.
- When an agent check needs a built cross-repo prerequisite running, check that repo out in a temporary `git worktree`, set up as `## Final checks` sets up its rerun, at the branch tip of the first active child reached from the prerequisite by following folded-into links, or at `origin/<base>` when those links end at a child that has reached the base. Say so in the worker's brief and Report, and remove the worktree after. A check that needs a deployment is person-only.
- At the end of each child's run, **Stop** included, run `### Merge-up pass`, then find Status again.

### Branch

In `## Branch`, after its fetch of a recorded base, a child uses its branch, with its parent branch as `### Status` finds it:

- First, for each branch in its chain up to its own, run `git fetch origin <branch>` when `git ls-remote origin refs/heads/<branch>` lists it. Where a local branch exists too, fast-forward it to `origin/<branch>` when `git merge-base --is-ancestor <branch> origin/<branch>` succeeds (`git merge --ff-only origin/<branch>` on the checked-out branch, else `git branch -f <branch> origin/<branch>`). When neither that nor `git merge-base --is-ancestor origin/<branch> <branch>` succeeds, they have diverged: stop, naming the branch.
- Switch to the branch when it exists locally or on `origin`. Else create it with `git switch -c <branch> --no-track <tip or base ref>`, from the parent branch's tip, or the base ref when the parent branch is the base.
- When `git config branch.<branch>.gh-merge-base` does not name the parent branch, set it with `git config branch.<branch>.gh-merge-base <parent branch>`. When the branch has an open PR whose base is not the parent branch, run `gh pr edit <url> --base <parent branch>`.

### Catch-up

In each of the child's repos, walk the chain from the lowest branch that lacks its parent branch's tip (`git merge-base --is-ancestor <parent branch tip> <branch>` fails) up to this child, merging each branch's parent branch into it as `### Merges` says. Catch-up pushes nothing. When a branch cannot be fixed, stop.

### Merge-up pass

In each repo with a chain, go from the lowest branch that holds commits the branch above it or `origin/<branch>` lacks up through the last child in run order that changes the repo and has a branch there:

- On reaching the running child's branch, with the branches below it pushed and their checked commits written, judge whether the running child is built as `### Status` does. When it is not, the pass ends below it.
- Before merging into a branch, and again before pushing it, read its PR state as `### Status` reads it. When its child has now reached the base or is folded, merge and push nothing to it, and retarget the child above as Status does.
- Merge each branch's parent branch into it, when it lacks the parent branch's tip, as `### Merges` says.
- Push each branch with commits `origin/<branch>` lacks, with `git push origin <branch>`, once its checks pass, bottom up. Above the running child, push a branch only when `origin/<branch>` exists and the commits it holds that `origin/<branch>` and its parent branch both lack (`git rev-list <branch> ^origin/<branch> ^<parent branch>`) are all this pass's merges and fixes. When its child has every milestone marked and already has a checked commit for that repo, record the pushed tip as its checked commit.
- The pass stops at a branch, after any merge into it, and pushes nothing above it, when the branch cannot be fixed (in this pass or earlier in the run), or holds commits `origin/<branch>` lacks and is not pushed (other than a branch whose child has now reached the base or is folded).

Report each branch the pass merged into, pushed or stopped at, with its checks.

### Every child built

When every child is built and some child has not reached the base, ask (routine) whether to run the parent's `## End-to-end checks` on each repo's stack tip, recommending yes. A repo's stack tip is the branch tip of its chain's last child, else `origin/<base>`. Run them as `### Every child merged` step 1 runs them, with each repo at its stack tip in place of `origin/<base>`. Report each repo's commit checked and each check's result. On a failure, name `/graft:roadmap <roadmap>` to revise the child that owns the cause.

### Every child merged

When the work is a roadmap and every child has reached the base:

1. Run `git fetch origin <base>`, the default branch included, in each repo the children list and each repo Status counted for any child. Run the parent's `## End-to-end checks` with each repo at `origin/<base>`, in a temporary `git worktree` per repo set up as `## Final checks` sets up its rerun, then remove the worktrees. Sort its Manual checks by common.md's `## Manual check sorting`. Automated and agent-runnable checks run through one `graft:worker` briefed as `## Agent checks` briefs, and person-only checks go to Report as deferred.
2. Report each repo's commit checked and each check's result. On a failure, stop and name `/graft:roadmap <roadmap>` to plan a fix child.
3. Once they pass, close the parent's `issue:` and each issue its `## References` resolves, as `### Status` closes a child's issue, with the checked commits as the comment.
4. Follow `orchestrate.finishedPlan` for the roadmap's folder as `## Finish the plan` does for a plan file. `archive` moves it to `~/.my-graft/.claude/graft/plans/<repo>/<roadmap>/`, following common.md's `## My Graft ignore probe` with the fallback `~/.my-graft/.claude/plans/<repo>/<roadmap>/`, and using `<roadmap>-2`, `<roadmap>-3` and so on when the target exists.
5. Go to `## Report`, skipping `## Branch`, `## Before shots`, `## Execute`, `## Clean up`, `## Final checks`, `## Agent checks`, `## Screenshots`, `## Raise a PR` and `## Finish the plan`.
