## Workspace mode

Applies in common.md's workspace mode. This file changes each section of orchestrate's `SKILL.md` it names; everything else applies as written, and wherever orchestrate's text says the repo, the branch or the PR, it means each repo's.

- **Repos**: those the plan's `## Repos` lists, plus any this run adds. With no `## Repos` (a task list), ask the user which repos under the root the work covers. Stop when there are none. Before Branch, add a listed repo that is missing with its recorded command (the line's text after the path, before any `; base <branch>`). A milestone that needs a repo not yet listed adds it as common.md's `## Workspace` says, then Branch runs in it.
- **Branch**: run it in each repo. Save each Resolves issue on one repo's branch only: the repo the issue belongs to, else the one with the most of the work, asking when unclear. Save it as Related on the others.
- **Execute**: commit a milestone in each repo it changed, staging only its files there.
- **Each pass** and **Clean up**: ranges are per repo. Record each repo's HEAD when Execute starts, or when the repo is added; a repo's first range starts there. A brief lists each repo's absolute path with its range.
- **Final checks**: run each repo's checks in that repo. The start-commit rerun puts every repo at its start commit (a temporary `git worktree` per repo, laid out as under the root), so a failure in an unchanged repo caused by another repo's change is the run's. `git status --porcelain` is empty in each repo; the root's own files are not checked.
- **Agent checks**: run each check with every repo on its branch, in the repos its milestone names. Flag a check still failing only on the PRs of the repos its milestone changed. `git status --porcelain` is empty in each repo, as in Final checks.
- **Raise a PR**: one worker per repo with commits on its branch, using that repo's `pr.state`. Each brief's Context, not its Arguments, names the repo's absolute directory. When there are several, raise them all (pushed-only PRs included), then for each PR read its body with `gh pr view <url> --json body`, put a line linking the other PRs just before its Graft line, replacing any such line already there, keep the rest of the body, and set it with `gh pr edit <url> --body-file <file>`, where `<file>` is a new file outside the repo holding the whole body.
- **Finish the plan**: when the plan is not inside a repo, `ls-files` fails with `not a git repository`; treat that as untracked.
- **Report**: branches, commits, ranges and checks per repo.
