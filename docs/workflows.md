# Choose a workflow

![Start with any of five commands. A report from /graft:research can feed the other four. /graft:execute and /graft:yolo start the build in the same session. With /graft:plan or /graft:roadmap, you review the saved plans and start the build yourself. Both routes use /graft:orchestrate to build, review and run checks, then /graft:pr to open pull requests.](./assets/workflows.svg)

The examples below use an app that exports orders to CSV. Pick one based on what you know and which decisions you want to make.

## I want to plan and build together

The orders page already has filters, but the CSV always includes every order. You know what the download should contain and want a say in how it works.

```text
/graft:execute Export all orders that match the filters, across every page.
Keep the CSV columns unchanged. Add a test with two pages of results.
```

Answer the planning questions as they come up. For example, should the CSV follow the sort order on screen? [`/graft:execute`](./commands.md#graftexecute) reviews the plan and starts building in the same conversation. If there were no questions, Graft asks before it builds.

By default, Graft opens a draft pull request. Add `no PR` to keep the commits local.

## I want Graft to make the decisions

You know which cases the CSV writer needs to handle and are happy for Graft to choose the test structure and fixtures.

```text
/graft:yolo Test order exports with commas, quotes and line breaks in names.
Read the CSV back and check that each name is unchanged. Only edit tests.
```

[`/graft:yolo`](./commands.md#graftyolo) asks only when the request is unclear. You can check its choices in the plan's **Decisions** section and the final report.

**Check your working tree first.** Graft commits related changes and stashes unrelated ones. It restores the stash when it can and reports anything left stashed. By default, it opens the PR ready for review or marks an existing draft ready. You still decide when to merge.

## I want to read the plan first

Large exports time out. You've decided to move them to a background job, but you want to review how retries work before Graft changes any code.

```text
/graft:plan Move order exports to a background job. Let users leave the page
and return to download the file. Prevent retries from starting duplicate jobs.
```

[`/graft:plan`](./commands.md#graftplan) saves a Markdown file in `.claude/graft/plans/`. Read it with a specific failure in mind. If the server starts a job but the browser loses the response, how does the retry find the original job? Ask for revisions now, or pass the plan name to `/graft:plan` later.

When you're happy with the plan, run `/clear` to start the build with fresh context. Give [`/graft:orchestrate`](./commands.md#graftorchestrate) the plan name without `.md`, as in this example for `background-exports.md`.

```text
/graft:orchestrate background-exports
```

## I need to understand the problem

You know large exports time out, but you don't yet know where the time goes. Investigate before committing to a background job.

```text
/graft:research Why do exports time out at 50,000 orders? Use generated data
locally to measure time spent querying orders, writing the CSV and sending it.
```

[`/graft:research`](./commands.md#graftresearch) saves its findings in `.claude/graft/research/<name>/report.md` without changing your code.

Run `/clear`, then pass the report name to the next command. This example uses the findings from `export-timeouts` to plan a fix.

```text
/graft:plan export-timeouts
```

## I need several pull requests

The API, download page and rollout each need their own review. Use a roadmap to split the work into changes you can test and merge separately.

```text
/graft:roadmap Roll out background order exports in three PRs.
1. Add the job API and worker.
2. Put the new download page behind a feature flag.
3. Enable it for everyone. Keep the old download path for rollback.
```

[`/graft:roadmap`](./commands.md#graftroadmap) saves `roadmap.md` and a plan for each PR in `.claude/graft/plans/<name>/`. Keep that folder out of Git. To share the plans as GitHub issues, add `github` to the request.

Review the plans, run `/clear`, then start the build by name. This example uses `order-exports`.

```text
/graft:orchestrate order-exports
```

1. **Choose where to pause.** For this rollout, you might stop after the API and worker to check the job status response before building the page.
2. **Review the stack.** In one repo, the page PR builds on the API branch and the rollout PR builds on the page branch. You can review the API while Graft works on the page. The **Progress** table in `roadmap.md` tracks each plan.
3. **Merge in order.** Follow the order in the report. Use a merge commit and delete each merged branch so GitHub retargets the next PR.
4. **Check the result.** Run `/graft:orchestrate order-exports` again after merging. Once all the PRs have merged, Graft runs the end-to-end checks on the combined result.

See [how stacked PRs work](./commands.md#roadmaps) for dependencies and progress tracking. If the API and web app live in separate repos, [set up their parent folder](./workspaces.md) before you start.

## How do I review the result?

Start with the final report. Check what passed, what failed and what Graft left for you. A check that affects something outside the repo, such as emailing a download link, needs [your permission](./commands.md#checks).

| What you want                   | Command                                      | What happens                                                                                                     |
| ------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Comment on the changes yourself | [`/graft:diff`](./commands.md#graftdiff)     | Publishes a private claude.ai artifact that includes uncommitted changes. Send comments to Claude from the page. |
| Get another review              | [`/graft:review`](./commands.md#graftreview) | Both reviewers check the branch or PR. You pick which findings to fix or post.                                   |
| Open a PR after using `no PR`   | [`/graft:pr`](./commands.md#graftpr)         | Pushes your committed changes. If a PR is already open, Graft rewrites its title and body.                       |

## What happens when the conversation fills up?

Claude Code can compact a long conversation. Graft rereads its instructions and checks roadmap progress against the repos. Plans and commits stay on disk, but some details of the conversation can be lost.

Use `/clear` between stages. Clearing an active build starts a new conversation. Use `/resume` to reopen the earlier one.

Back to the [README](../README.md).
