// Follows skills/pr/SKILL.md: Start, Preconditions, Body (no template, no Resolves line as no issue
// applies), Title, Screenshots (common-screenshots.md's after-shot step as a caller with no before
// state: its own run folder, Linked worktree (the main working tree, so no question), Host check,
// Record, Capture, Restore and Publish-reader check), Create (draft from pr.state, attaching the
// approved screenshot) and Clean-up (left where written, as `orchestrate.finishedPlan` is `leave`).
import type { Scenario } from "../events.ts";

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
  id: "pr",
  title: "PR",
  kind: "continue",
  settings: { "pr.state": "draft", "orchestrate.finishedPlan": "leave" },
  events: [
    { type: "prompt", text: "/graft:pr" },
    { type: "caption", text: "PR writes a short description from the branch and raises it." },
    {
      type: "tool",
      name: "Bash",
      args: "node ${CLAUDE_SKILL_DIR}/../settings.ts /home/acme/notes-api",
      result: "Defaults: pr.state draft, finished plan leave",
    },
    {
      type: "tool",
      name: "Bash",
      args: "gh repo view --json defaultBranchRef,nameWithOwner",
      result: '{"defaultBranchRef":{"name":"main"},"nameWithOwner":"acme/notes-api"}',
    },
    {
      type: "tool",
      name: "Bash",
      args: "gh pr list --head add-rate-limiting --state open --limit 100 --json url,baseRefName,headRepositoryOwner",
      result: "[]",
    },
    {
      type: "tool",
      name: "Bash",
      args: "git config branch.add-rate-limiting.gh-merge-base",
      result: "(exit 1, no output)",
    },
    { type: "tool", name: "Glob", args: "**/pull_request_template.md", result: "No files found" },
    {
      type: "tool",
      name: "Bash",
      args: "git log -10 --format=%s origin/main",
      result: "Add note search\nReject empty note titles\n... (plain imperative subjects)",
    },
    {
      type: "say",
      text: "The branch has no open PR, so the after-shot step runs before Create, with no before shots, in a run folder of its own.",
    },
    {
      type: "tool",
      name: "Bash",
      args: "mktemp -d",
      result: "/tmp/tmp.k3VqT9",
    },
    {
      type: "tool",
      name: "Bash",
      args: "git -C /home/acme/notes-api rev-parse --absolute-git-dir",
      result: "/home/acme/notes-api/.git",
    },
    {
      type: "tool",
      name: "Bash",
      args: "git -C /home/acme/notes-api rev-parse --path-format=absolute --git-common-dir",
      result: "/home/acme/notes-api/.git",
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
    {
      type: "say",
      text: "The main working tree, gh 2.99.1 and github.com, so no question and the step goes ahead. Record: the branch, tree, HEAD and worktrees, so Restore can put them back.",
    },
    { type: "tool", name: "Bash", args: "git branch --show-current", result: "add-rate-limiting" },
    { type: "tool", name: "Bash", args: "git status --porcelain", result: "(no output)" },
    {
      type: "tool",
      name: "Bash",
      args: "git rev-parse HEAD",
      result: "9c41e07d2b5a8f3e1c6d4a0b7e9f2c5d8a1b3e6f",
    },
    {
      type: "tool",
      name: "Bash",
      args: "git worktree list",
      result: "/home/acme/notes-api  9c41e07 [add-rate-limiting]",
    },
    {
      type: "agent.start",
      id: "pr-worker-shots",
      agent: "graft:worker",
      description: "Capture: after shots of the changed screens on the branch",
    },
    {
      type: "agent.done",
      id: "pr-worker-shots",
      report: `Started the server from the working tree, sent 100 requests, then opened /notes in a browser and captured the 429 reply with its Retry-After. Wrote the after shot ${SHOT} (group: Rate limit reply; description: Shown after 100 requests a minute.) and stopped the server.`,
    },
    {
      type: "say",
      text: "Restore: the branch, tree, HEAD and worktrees match the record, so there is nothing to restore.",
    },
    {
      type: "agent.start",
      id: "pr-publish-reader",
      agent: "graft:publish-reader",
      description: "Read the screenshot before it is published",
    },
    {
      type: "agent.done",
      id: "pr-publish-reader",
      report: `Read ${SHOT} in full: a JSON 429 body and its headers on localhost. No findings.`,
    },
    {
      type: "tool",
      name: "Bash",
      args: "git push -u origin add-rate-limiting",
      result: "branch 'add-rate-limiting' set up to track 'origin/add-rate-limiting'.",
    },
    {
      type: "tool",
      name: "Bash",
      args: `gh pr create --draft --base main --title "${TITLE}" --body-file <path>`,
      result: "https://github.com/acme/notes-api/pull/18",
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
    {
      type: "say",
      text: `Opened draft PR #18, attaching the screenshot with --attach under ## Screenshots: https://github.com/acme/notes-api/pull/18. orchestrate.finishedPlan is leave, so the screenshot stays at ${SHOT}.`,
    },
    { type: "end" },
  ],
};

export default scenario;
