// Follows skills/orchestrate/SKILL.md: Start, Find the work (a finalised plan with the footer),
// Branch, Before shots (a run started, with no before-shot step as the work is not a UI fix),
// Execute (milestone 3's Manual check is agent-runnable, so no person-only check remains), Commit
// and review (go on past milestones 1 and 2, then one final pass after Clean up), Each pass, Clean
// up, Final checks, Agent checks (the 429 check passes first time), Screenshots
// (common-screenshots.md's after-shot step, condensed, with after shots only), Raise a PR (a worker
// following skills/pr/SKILL.md with the attach request, draft from pr.state), Finish the plan (left
// in place) and Report.
import type { Scenario } from "../events.ts";

const PLAN = ".claude/graft/plans/add-rate-limiting.md";
const SHOT = "/tmp/notes-api-shots/after-notes-429.png";
const TITLE = "Add rate limiting to the notes API";
const BODY = `## What

Each client can make 100 requests a minute to the notes API by default. Past that, requests get 429 with a \`Retry-After\` in seconds.

## Why

One busy client could slow the API for everyone.

## How

An in-memory fixed window keeps it free of new dependencies. It assumes one instance; counts reset on restart.

_Graft: AI has reviewed and adversarially reviewed these changes._

## Screenshots

### Rate limit reply

Shown after 100 requests a minute.

![GET /notes answering 429 after 100 requests](https://github.com/user-attachments/assets/3f6b1c2e-8a4d-4e0b-9c7a-2d5e1f0a7b64)`;

const scenario: Scenario = {
  id: "orchestrate",
  title: "Orchestrate",
  kind: "continue",
  settings: {
    "common.reviewerModel": "opus",
    "orchestrate.finishedPlan": "leave",
    "pr.state": "draft",
  },
  events: [
    { type: "prompt", text: "/graft:orchestrate add-rate-limiting" },
    {
      type: "caption",
      text: "Orchestrate hands the plan to agents, commits each milestone and reviews the lot.",
    },
    {
      type: "tool",
      name: "Bash",
      args: "git rev-parse --show-toplevel",
      result: "/home/acme/notes-api",
    },
    {
      type: "tool",
      name: "Bash",
      args: "node ${CLAUDE_SKILL_DIR}/../settings.ts /home/acme/notes-api",
      result: "Defaults: finished plan leave, pr.state draft",
    },
    {
      type: "tool",
      name: "Read",
      args: PLAN,
      result: "status: finalised, Plan by Graft. footer, no open questions",
    },
    {
      type: "tool",
      name: "Bash",
      args: "gh repo view --json defaultBranchRef --jq .defaultBranchRef.name",
      result: "main",
    },
    { type: "git.branch", name: "add-rate-limiting" },
    {
      type: "tool",
      name: "Bash",
      args: "git log -10 --format=%s main",
      result: "Add note search\nReject empty note titles\n... (plain imperative subjects)",
    },
    {
      type: "say",
      text: "Before shots: started a screenshot run. The work adds a 429 reply, not a UI fix, so no before-shot step, and the run records that.",
    },
    { type: "chapter", id: "orchestrate-execute", title: "Execute" },
    {
      type: "say",
      text: "Milestone 3's Manual check (101 requests in a minute to a local server, the last gets 429) is agent-runnable and has no external effect, so it runs in Agent checks once the branch is finished, and no person-only check is left to defer. Milestones 1 and 2 are independent and touch different files, so two workers run in parallel.",
    },
    {
      type: "agent.start",
      id: "worker-limiter",
      agent: "graft:worker",
      description: "Milestone 1: limiter middleware",
      from: PLAN,
    },
    {
      type: "agent.start",
      id: "worker-config",
      agent: "graft:worker",
      description: "Milestone 2: config and env docs",
      from: PLAN,
    },
    {
      type: "agent.done",
      id: "worker-config",
      report:
        "Added RATE_LIMIT_MAX and RATE_LIMIT_WINDOW_MS to src/config.js with test/config.test.js, and to the README table. node --test test/config.test.js passes.",
    },
    {
      type: "file.modify",
      path: "README.md",
      edits: [
        {
          find: "| `PORT`   | `3000`  |\n",
          replace:
            "| `PORT`   | `3000`  |\n| `RATE_LIMIT_MAX` | `100` |\n| `RATE_LIMIT_WINDOW_MS` | `60000` |\n\nRate limiting was added so that one busy client cannot slow the API down for everyone else.\n",
        },
      ],
    },
    { type: "git.commit", id: "m2", subject: "Add rate limit config", by: ["worker-config"] },
    {
      type: "agent.done",
      id: "worker-limiter",
      report:
        "Added createRateLimiter in src/middleware/rate-limit.js with tests for the window and the 429. node --test test/rate-limit.test.js passes.",
    },
    {
      type: "git.commit",
      id: "m1",
      subject: "Add rate limiter middleware",
      by: ["worker-limiter"],
    },
    {
      type: "say",
      text: "Both commits add new code with no outside callers, so no review yet. Milestone 3 wires the limiter in.",
    },
    {
      type: "agent.start",
      id: "worker-routes",
      agent: "graft:worker",
      description: "Milestone 3: wire into routes",
      from: PLAN,
    },
    {
      type: "agent.done",
      id: "worker-routes",
      report:
        "Mounted a limiter made per app on /notes in src/app.js, with tests for the 429 and Retry-After. npm test passes.",
    },
    { type: "git.commit", id: "m3", subject: "Rate limit the notes routes", by: ["worker-routes"] },
    { type: "chapter", id: "orchestrate-clean-up", title: "Clean up" },
    {
      type: "agent.start",
      id: "comment-editor",
      agent: "graft:comment-editor",
      description: "Comments on the branch's changes",
    },
    {
      type: "agent.start",
      id: "docs-editor",
      agent: "graft:docs-editor",
      description: "Docs on the branch's changes",
    },
    {
      type: "agent.done",
      id: "comment-editor",
      report: "Removed 4 comments that restated the code, kept 1 on the window reset. Lint passes.",
    },
    {
      type: "agent.done",
      id: "docs-editor",
      report: "Cut a paragraph on why limits exist from the README; the table says what to set.",
    },
    {
      type: "file.modify",
      path: "README.md",
      edits: [
        {
          find: "\nRate limiting was added so that one busy client cannot slow the API down for everyone else.\n",
          replace: "",
        },
      ],
    },
    {
      type: "git.commit",
      id: "tidy",
      subject: "Tidy rate limiting comments and docs",
      by: ["comment-editor", "docs-editor"],
    },
    { type: "chapter", id: "orchestrate-review", title: "Final review" },
    {
      type: "say",
      text: "Milestone 3 changes src/app.js, which has callers outside the plan, so the final pass over main..HEAD runs both reviewers. The brief gives the clean-up commit's diff and its intent.",
    },
    {
      type: "agent.start",
      id: "final-reviewer",
      agent: "graft:reviewer",
      description: "Review main..HEAD against the plan",
    },
    {
      type: "agent.start",
      id: "final-adversarial",
      agent: "graft:adversarial-reviewer",
      description: "Challenge main..HEAD",
    },
    {
      type: "agent.done",
      id: "final-reviewer",
      report:
        "Ship it with one fix: Retry-After is sent in milliseconds (rate-limit.js:21), but clients read it as seconds.",
    },
    {
      type: "agent.done",
      id: "final-adversarial",
      report:
        "Ship it with the same fix: a client honouring Retry-After waits 1000 times too long. Nothing else holds up.",
    },
    {
      type: "agent.start",
      id: "worker-fix",
      agent: "graft:worker",
      description: "Send Retry-After in seconds",
    },
    {
      type: "agent.done",
      id: "worker-fix",
      report:
        "Rounded the remaining window up to whole seconds and updated the test. npm test passes.",
    },
    { type: "git.commit", id: "fix", subject: "Send Retry-After in seconds", by: ["worker-fix"] },
    { type: "say", text: "Checked the fix myself: the header and its test now use seconds." },
    { type: "chapter", id: "orchestrate-checks", title: "Final checks" },
    { type: "tool", name: "Bash", args: "npm test", result: "# tests 18\n# pass 18\n# fail 0" },
    { type: "tool", name: "Bash", args: "npm run lint", result: "No problems found" },
    { type: "tool", name: "Bash", args: "git status --porcelain", result: "(no output)" },
    { type: "chapter", id: "orchestrate-agent-checks", title: "Agent checks" },
    {
      type: "agent.start",
      id: "worker-agent-checks",
      agent: "graft:worker",
      description: "Run milestone 3's Manual check on the branch",
      from: PLAN,
    },
    {
      type: "agent.done",
      id: "worker-agent-checks",
      report:
        "Ran on 9c41e07: started the server, sent 101 requests to GET /notes within a minute. Requests 1 to 100 got 200; request 101 got 429 with Retry-After: 42. Stopped the server; the tree is as I found it.",
    },
    { type: "tool", name: "Bash", args: "git status --porcelain", result: "(no output)" },
    { type: "chapter", id: "orchestrate-screenshots", title: "Screenshots" },
    {
      type: "say",
      text: "notes-api gets a PR, so the after-shot step covers it, in the run Before shots started, which records no before-shot step: after shots only. It is the main working tree, so no question.",
    },
    {
      type: "tool",
      name: "Bash",
      args: "gh --version",
      result: "gh version 2.99.1 (2026-10-02)",
    },
    {
      type: "tool",
      name: "Bash",
      args: "gh repo view --json url",
      result: '{"url":"https://github.com/acme/notes-api"}',
    },
    { type: "tool", name: "Bash", args: "git status --porcelain", result: "(no output)" },
    {
      type: "agent.start",
      id: "worker-shots",
      agent: "graft:worker",
      description: "Capture: after shots of the changed screens on the branch",
    },
    {
      type: "agent.done",
      id: "worker-shots",
      report: `No before shots, so after shots only. Started the server from the working tree, sent 100 requests, then opened /notes in a browser and captured the 429 reply with its Retry-After. Wrote the after shot ${SHOT} (group: Rate limit reply; description: Shown after 100 requests a minute.) and stopped the server.`,
    },
    {
      type: "say",
      text: "The branch, tree, HEAD and worktrees match the record, so there is nothing to restore.",
    },
    {
      type: "agent.start",
      id: "publish-reader",
      agent: "graft:publish-reader",
      description: "Read the screenshot before it is published",
    },
    {
      type: "agent.done",
      id: "publish-reader",
      report: `Read ${SHOT} in full: a JSON 429 body and its headers on localhost. No findings.`,
    },
    {
      type: "say",
      text: "The screenshot is approved, and goes in the pr worker's arguments with a request to attach it.",
    },
    { type: "chapter", id: "orchestrate-pr", title: "Raise a PR" },
    {
      type: "agent.start",
      id: "worker-pr",
      agent: "graft:worker",
      description:
        "Raise the PR as skills/pr/SKILL.md describes, attaching the approved screenshot",
    },
    {
      type: "agent.done",
      id: "worker-pr",
      report: `No PR template, so What, Why and How with the Graft line, and below it the screenshot under ## Screenshots with a Rate limit reply sub-heading. Pushed add-rate-limiting and opened draft PR #18 with --attach ${SHOT}.`,
    },
    {
      type: "pr.open",
      number: 18,
      title: TITLE,
      branch: "add-rate-limiting",
      base: "main",
      draft: true,
      commits: ["m2", "m1", "m3", "tidy", "fix"],
      body: BODY,
    },
    { type: "chapter", id: "orchestrate-report", title: "Report" },
    {
      type: "say",
      text: "Branch add-rate-limiting: 5 commits, three milestones, the clean-up and one review fix, in draft PR #18: https://github.com/acme/notes-api/pull/18. Final pass over main..HEAD: graft:reviewer and graft:adversarial-reviewer; acted on Retry-After in seconds. npm test and npm run lint pass.",
    },
    {
      type: "say",
      text: `Agent-run check, milestone 3, on 9c41e07: start the server, send 101 requests in a minute, and see the last one get 429. Passed: request 101 got 429 with Retry-After: 42. No person-only checks to defer. One screenshot attached to PR #18; orchestrate.finishedPlan is leave, so it stays at ${SHOT}, and the plan stays in place.`,
    },
    { type: "end" },
  ],
};

export default scenario;
