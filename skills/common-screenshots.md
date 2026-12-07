# Shared screenshot rules

Skills follow the sections they name.

## Screenshots

Screenshots are taken in two steps:

- The before-shot step, at the start of a run before the work changes anything, for the repos the caller expects the work to change visibly.
- The after-shot step, at the end before a PR is raised, for each repo whose PR will be raised.

A caller with no before state (a direct `/graft:pr`) takes after shots only and never touches the keyed folder or `current`: its run folder comes from `mktemp -d`, outside the keyed folder, and holds its linked-worktree answer. No screenshots is not a failure. Every capture launches the app from the repo's own working tree, never from a git worktree it adds.

**Plan section.** When the plan has a `## Screenshots` section, it decides whether each step runs where it says so, and overrides the capture guidance below where they differ. It cannot remove Record, Restore, Publish-reader check, launching from the repo's own working tree, never committing, or stopping every process started.

**Run state.** Only orchestrate starts a run, and each new run replaces `current`. The keyed folder is `${TMPDIR:-/tmp}/graft-screenshots-$(id -u)/<key>/`, where `<key>` is `printf '%s\n%s' <root> <branch> | shasum -a 256 | cut -c1-12` for the repo's absolute top level and the run's branch, with `sha256sum` in place of `shasum -a 256` when `command -v shasum` finds none. In workspace mode, `<key>` hashes the workspace root alone: `printf '%s' <root> | shasum -a 256 | cut -c1-12`. When `<key>` comes out empty, stop the step and say why in Report. Starting a run creates the keyed folder with `mkdir -p`, makes the run's subfolder with `mktemp -d <keyed folder>/run-XXXXXX`, and writes the subfolder's name to the keyed folder's `current` file. The coordinator resolves the run's folder with `cd <dir> && pwd -P` once and passes that path in briefs. The subfolder holds whether the before-shot step ran, the before shots, a `manifest` with one line per before shot (its path, the screen it shows, its repo and the commit it shows), and the linked-worktree answer. Read them from the subfolder `current` names, not from memory or another subfolder.

**Linked worktree.** Before each step's capture, check each repo that gets screenshots. When `git -C <root> rev-parse --absolute-git-dir` differs from `git -C <root> rev-parse --path-format=absolute --git-common-dir`, ask, unless the run's folder holds an answer naming that repo or the caller gives a fixed one (not routine; in workspace mode, one question naming every such repo):

- **Capture here anyway**: capture in that working tree.
- **Skip screenshots**: take no screenshots of those repos.
- **Later**: take none, and Report lists the screens to capture and attach by hand.

Write the answer, with the repos it names, to the run's folder. It holds for those repos for the rest of the run; the after-shot step asks about any other linked-worktree repo it covers.

Shared steps:

- **Host check**: skip the step, saying why in Report, when `gh --version` is below 2.99.0, or when the host of `gh repo view --json url` is neither `github.com` nor a host ending in `.ghe.com`.
- **Record**: record `git branch --show-current`, `git status --porcelain`, `git rev-parse HEAD` and `git worktree list`. When `git status --porcelain` lists files, skip the step for that repo and say so in Report.
- **Restore**: restore the tree. Restore each tracked path the step changed with `git -C <root> restore --staged --worktree -- <path>`, and remove each untracked path that was not listed before with `git -C <root> clean -fd -- <path>`, never with `-x`. Leave every path the record lists alone. Then, when the branch or `HEAD` differs from the record, run `git switch <recorded branch>` (`git switch --detach <recorded HEAD>` when no branch was recorded), then `git reset --keep <recorded HEAD>`. When the branch, `HEAD` or the worktree list differs from the record, remove the extra worktrees and drop the screenshots this step captured.
- **Publish-reader check**: send a `graft:publish-reader` with every screenshot's absolute path, before shots included. Approve only the images it reports as read in full with no findings. Drop the flagged and unread ones and name them in Report.

Every Capture brief names the work's goal (the plan's or task's goal for orchestrate; the arguments and commit subjects for a direct `/graft:pr`) and the plan's `## Screenshots` section when there is one, and says:

- Launch the app from the working tree as the developer normally would, with a browser automation tool or a project skill that launches the app, and choose which services to run. Static images or animations are your choice.
- Never run commands that migrate, seed or reset data. Never commit. Stop every process you start.

**Before-shot step.** Run Linked worktree, Host check, Record, Capture and Restore. The Capture `graft:worker`'s brief also gives the run's subfolder and says:

- Capture the screens the work will change, as they are now.
- Write the images to the run's subfolder with file names starting `before-`, add a `manifest` line for each, and report their absolute paths, or why you captured none.

**After-shot step.** Run Linked worktree, Host check, Record, Capture, Restore and Publish-reader check. The Capture `graft:worker`'s brief also names the PR's base (found as pr's `## Preconditions` finds it; each repo's in workspace mode) and the current run's before shots with their `manifest` lines, and says:

- Decide whether the branch changes something visible that you can capture, and whether a capture would help a reviewer.
- Capture the changed screens on the branch. For each before shot, capture its screen with the same data and viewport, and report which before shot each after shot matches.
- Write the images to a temporary folder outside the repo with file names starting `after-`, and report their absolute paths, or why you captured none.
- Report each after shot's group and what it shows. A group has a sub-heading naming the screen or state in user terms, and an optional description of one or two sentences. Shots that belong together share a group.

Drop each before shot with no matching approved after shot, and name it in Report.

**Workspace mode.** Run Linked worktree and Host check per repo that gets screenshots, skipping the repos either rules out. Run Record and Restore for every repo the run covers (the repos `## Repos` lists, the repos the run adds, and for a task list the repos the user named), whether or not it gets screenshots. When Record finds any repo the launch can touch dirty, skip the step and say so in Report. The worker's brief asks which repo each image shows. Attach a screenshot only to the PR of the repo whose change it shows, splitting a group that spans repos across their PRs.

**Attach request.** When there are approved screenshots, the caller adds to the pr worker's **Arguments** a request to attach them in their layout: each group in order, with its sub-heading, its description, then its entries, each a pair (before path, after path, screen) or a single image (path, what it shows). Before shots come from the run's `manifest`; a pair whose before shot was dropped is a single image. The request tells the worker to stop and report an attach failure without retrying. A direct `/graft:pr` attaches them itself, in the same layout.

**Attach failure.** Never retry the upload. When the branch has an open PR (looked up as pr's `## Preconditions` does; per repo in workspace mode), put it in the state the pr arguments name with `gh pr ready <url>` or `gh pr ready <url> --undo`; with none named, a PR created in this attempt goes to `pr.state` and an existing PR keeps its state. Then read its body with `gh pr view <url> --json body`, edit it in this order, and set it with `gh pr edit <url> --body-file <file>`, where `<file>` is a new file outside the repo holding the whole edited body:

1. Remove each reference that still points at a local path.
2. Per entry: drop a pair with neither side uploaded (its table row, or its four `**Before**`/media/`**After**`/media paragraphs) and a single entry not uploaded. In a pair with one side uploaded, write `_Not attached_` in place of the missing side's media.
3. Remove each table with no rows (header included), each group with no entries (sub-heading and description), and the `## Screenshots` heading Graft added when no group is left.

When there is no PR, raise it without screenshots (orchestrate sends the pr worker again without the screenshot request). Name the failure in Report.

**Stale images.** When a fix commit pushed after the PR is raised (a PR milestone's agent checks, or a pause fix) changes what an after shot shows, run the after-shot step's Record, Capture, Restore and Publish-reader check again for the after shots only, and replace the old references in the PR's body, read and set as **Attach failure** does, attaching the new images as pr's **Screenshots.** paragraph describes. Replace each old reference in place, re-rendering its entry by pr's layout rules. **Attach failure** applies to this upload too.

**Clean-up.** Once every post-PR check and pause has settled, or at a stop, the image files, before shots included, follow `orchestrate.finishedPlan`, whether or not orchestrate's `## Finish the plan` runs. When it is `archive` and the plan is archived, clean up after `## Finish the plan`:

- `archive`: move them to `~/.my-graft/.claude/graft/plans/<repo>/<name>-screenshots/`, creating the folder. Follow common.md's `## My Graft ignore probe`, falling back to `~/.my-graft/.claude/plans/<repo>/<name>-screenshots/`. `<repo>` follows common.md's `## Repo name`. `<name>` is the plan's archived file name without `.md` (its `-N` suffix included), else the plan's file name without `.md`; for a task list or a direct `/graft:pr`, it is the branch with `/` replaced by `-`. When the folder exists, use `<name>-screenshots-2/`, `<name>-screenshots-3/` and so on. When a file of the same name is already there, add `-2`, `-3` and so on before its extension. Never overwrite a file.
- `delete`: delete them.
- Otherwise, leave them where they were written.

Then delete the run's `manifest`, its linked-worktree answer, its record of whether the before-shot step ran, and the run's folder once it is empty. For an orchestrate run, also delete `current` when it still names that subfolder, and remove the keyed folder once it is empty. Never touch another run's subfolder.

Report gives the images' final paths.
