---
name: roadmap
description: Plans work too big for one plan as plan does, writing a parent plan and one plan per shippable child under .claude/graft/plans/<name>/. Can publish them to GitHub as a parent issue with sub-issues. Never implements.
argument-hint: "[roadmap name | plan path | plan name | research path | research name | topic] [issues] [reviewer model: sonnet | opus (default) | fable] [publish: local (default) | github]"
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../settings.ts *)
---

You run plan's phase to write a roadmap: a parent plan and one child plan per feature that can merge and be tested on its own. Read `${CLAUDE_SKILL_DIR}/../plan/SKILL.md` and follow it, changed only as this file says. In the files it reads, read `CLAUDE_SKILL_DIR` as `${CLAUDE_SKILL_DIR}`.

**Arguments:** $ARGUMENTS

## Start

- The publish choice is `github` or `local` when the arguments say either anywhere; otherwise `github` when `roadmap.md` records `issue:`, else `roadmap.publish`. A word that belongs to the topic stays in it; ask when it is unclear. The rest is plan's `$ARGUMENTS`.
- Plan's `## Outside a repo` does not apply. Outside a repo and outside common.md's workspace mode, stop as its `## Workspace` says.
- When the arguments ask to research first, read `${CLAUDE_SKILL_DIR}/../research/SKILL.md` and follow it until it concludes, leaving out its next step. Its report is then plan's work.

## Plan phase

- Plan's `## Find the work` stop on a roadmap does not apply. A roadmap found (`roadmap.md`, or a child plan beside one) is revised with its children. A plan or research found is context for a new roadmap named after it.
- In a repo, when the work would change another repo, stop. Name the folder that holds the repos, and say a roadmap across repos runs from there with `plan.outsideRepoPlans` set to `here` in that folder's `.claude/graft-settings.json`. Do not write the setting.
- A new roadmap's name follows plan's naming. When the name is taken, pick another and tell the user why. It is taken when:
  - `<root>/.claude/graft/plans/<name>.md`, `<root>/.claude/plans/<name>.md` or `<root>/.claude/graft/plans/<name>/` exists.
  - In any repo the roadmap lists, a branch `<name>` or `<name>/*` exists locally (`git branch --list '<name>' '<name>/*'`) or on `origin` (`git ls-remote --heads origin 'refs/heads/<name>' 'refs/heads/<name>/*'`).
  - In any repo the roadmap lists, a PR in any state has a head starting `<name>/` (`gh api --paginate "repos/<owner>/<repo>/pulls?state=all&per_page=100" --jq '.[].head.ref | select(startswith("<name>/"))'` prints any).
- Write the parent to `<root>/.claude/graft/plans/<name>/roadmap.md` and each child beside it as `<child>.md`. Never rename the folder or a child's file; plan's rename rule does not apply.
- The parent uses plan's template with these sections in place of `## Approach`, `## Screenshots` and `## Milestones`:
  - `## Children`: one line per child in run order, `- <child>: <what it ships>`, followed by ` after <child>, ...` when it needs others built first. Every child comes after the children it needs.
  - `## Progress`: only a `<!-- graft-progress:start -->` line and a `<!-- graft-progress:end -->` line. Orchestrate owns it; reviews and revisions never edit it.
  - `## Integration`: each contract the children share, and the child that defines it.
  - `## End-to-end checks`: **Automated** and **Manual** checks, run once every child has merged. Permission for one with an external effect goes in the parent's `## Decisions`.
- Issues in the arguments go on the parent as Resolves, never on a child.
- Each child is an ordinary plan with no PR, push or merge-up milestones.
- Each child records the base of every repo it changes, the default branch included: on its `## Repos` lines in workspace mode, else as `base:` in its front matter. A repo's base is its final merge target, and every child that changes the repo records the same one.
- Children that change a repo stack in run order, each on its stack parent, which orchestrate finds at run time. Never write a stack parent into a plan.
- When revising a roadmap with a child built or in review, read `### Status` in `${CLAUDE_SKILL_DIR}/../orchestrate/roadmap.md` for the terms below, then:
  - A refinement goes to the child that owns the code, as new milestones after its milestones marked ` (done <short sha>)`. A `graft:researcher` finds the owner: the child whose own range holds the commit `git blame` names for the lines. Ask when the lines span several children or no owner shows.
  - A known conflict the change will cause higher up the stack goes in the receiving child's `## Merge notes` section.
  - A refinement that is a new feature becomes a new child at the end of its repo's chain.
  - A child that has reached the base or is folded gets no new milestones; new work on it is a new child.
- Reviewers get the parent and every child, and check that each repo's recorded base matches across them.
- To finalise, run `## Publish` when it applies, then set `status: finalised` on the parent and every child. The next step names the roadmap: `/clear`, then `/graft:orchestrate <name>`.

## Publish

Runs when the publish choice is `github`. Plans are never read back from GitHub.

- When `gh --version` is below 2.94.0, skip publishing and say why.
- Each issue body is its plan file without the front matter, `## Progress` or `## Run notes`, written to a temporary file outside the repo. Before any `gh` command sends a body file, send a `graft:publish-reader` the absolute path of every body file not yet read since it last changed. Go on only when it reports each one read in full with no findings; otherwise stop publishing and report what it found.
- The parent issue is the `issue:` in `roadmap.md`'s front matter, else the first issue in the arguments. Otherwise create it with `gh issue create -R owner/repo --title "<title>" --body-file <body>`, its body between a `<!-- graft-roadmap:start -->` line and a `<!-- graft-roadmap:end -->` line, in the repo, or in workspace mode the repo the user picks (routine), recommending the one with the most of the work.
- Straight after choosing or creating the parent issue, and before creating any child's, record it as `issue: owner/repo#N` in the parent's front matter.
- Create each child's issue in the parent issue's repo, in run order, with `gh issue create -R owner/repo --title "<title>" --body-file <body> --parent <N>`, adding `--blocked-by <numbers>` (comma-separated) for the children it needs. Straight after each create, before the next, append ` (issue owner/repo#N)` to its `## Children` line and add `- Related owner/repo#N: <title>` to the child's `## References`.
- Once every child has its issue, write the parent issue's body:
  - Read it with `gh issue view <N> -R owner/repo --json body --jq .body`.
  - When it holds exactly one `<!-- graft-roadmap:start -->` line and one `<!-- graft-roadmap:end -->` line, in that order, replace the text between them with the roadmap, keeping any progress block (a `<!-- graft-progress:start -->` line to a `<!-- graft-progress:end -->` line) at the end of that section. Otherwise append a new marked section at the end, leave the existing text alone, and report it.
  - Write it with `gh issue edit <N> -R owner/repo --body-file <body>`.
- On a revision, update each existing child issue's body with `gh issue edit <N> -R owner/repo --body-file <body>`, set its blocked-by links to match its `## Children` line with `--add-blocked-by` and `--remove-blocked-by`, create issues only for new children, and rewrite the parent's body as above.
- The finalise report adds each issue's URL.

## After compaction

After compaction, Read `${CLAUDE_SKILL_DIR}/SKILL.md` and `${CLAUDE_SKILL_DIR}/../plan/SKILL.md` again. Read `${CLAUDE_SKILL_DIR}/../common.md` again, and `${CLAUDE_SKILL_DIR}/../orchestrate/roadmap.md` when this run has read it.
