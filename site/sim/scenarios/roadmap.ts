// Follows skills/roadmap/SKILL.md: Start (publish local from roadmap.publish), Plan phase running
// skills/plan/SKILL.md with Find the work (a new topic), a new roadmap's name checked as not taken,
// Check the Graft folder skipped as the folder exists (common.md), Understand, Settle the solution
// (no clarify question as the request has one sensible path), Write the plan as a parent
// roadmap.md and one child plan per child, Review and Finish with Review and finalise as a full
// pass over the parent and every child, and finalise with no Publish.
import type { Event, Scenario } from "../events.ts";

const DIR = ".claude/graft/plans/note-sharing";
const ROADMAP = `${DIR}/roadmap.md`;
const ACCOUNTS = `${DIR}/user-accounts.md`;
const OWNERSHIP = `${DIR}/note-ownership.md`;
const LINKS = `${DIR}/share-links.md`;

const PARENT = `---
status: draft
---

# Add user accounts and note sharing

## Goal

Let people sign in, keep their notes to themselves, and share a note with anyone by link.

## Children

- user-accounts: sign up and log in with a session cookie
- note-ownership: each note belongs to the user who wrote it after user-accounts
- share-links: a read-only link to one note after note-ownership

## Decisions

- Sign-in: session cookie (you)
- Sharing: read-only link (you)
- Session store: in memory, one process (default)

## Out of scope

- Sharing with named users.

## Progress

<!-- graft-progress:start -->
<!-- graft-progress:end -->

## Integration

- \`req.user\` holds the signed-in user's id; user-accounts defines it.
- \`requireUser\` answers 401 without a session; user-accounts defines it.
- \`notes.ownerId\` names a note's owner; note-ownership defines it.

## End-to-end checks

- **Automated**: \`npm test\`.
- **Manual**: sign up, write a note, open its share link in a private window, and see it read-only.

## Edge cases and risks

## Open questions

---

Plan by Graft.
`;

function child(
  title: string,
  goal: string,
  approach: string,
  milestone: string,
  files: string,
): string {
  return `---
status: draft
base: main
---

# ${title}

## Goal

${goal}

## Approach

${approach}

## Decisions

## Out of scope

## Milestones

### 1. ${milestone}

Files: ${files}.

## Edge cases and risks

## Open questions

---

Plan by Graft.
`;
}

const scenario: Scenario = {
  id: "roadmap",
  title: "Roadmap",
  kind: "start",
  endsWithoutPr: true,
  settings: {
    "common.reviewerModel": "opus",
    "plan.questionsPerRound": "3",
    "roadmap.publish": "local",
  },
  events: [
    { type: "prompt", text: "/graft:roadmap add user accounts and note sharing to the notes API" },
    {
      type: "caption",
      text: "Roadmap splits work too big for one plan into plans that merge on their own.",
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
      result: "Defaults: reviewer model opus, 3 questions per round, publish local",
    },
    {
      type: "tool",
      name: "Read",
      args: "src/app.js",
      result: "Routes mount on /notes behind express.json(), with no auth",
    },
    {
      type: "agent.start",
      id: "roadmap-research",
      agent: "graft:researcher",
      description: "Session auth for Express 4",
    },
    {
      type: "tool",
      name: "Bash",
      args: "git branch --list 'note-sharing' 'note-sharing/*'",
      result: "(no branches)",
    },
    {
      type: "tool",
      name: "Bash",
      args: "git ls-remote --heads origin 'refs/heads/note-sharing' 'refs/heads/note-sharing/*'",
      result: "(no heads)",
    },
    {
      type: "tool",
      name: "Bash",
      args: `gh api --paginate "repos/acme/notes-api/pulls?state=all&per_page=100" --jq '.[].head.ref | select(startswith("note-sharing/"))'`,
      result: "(no pull requests)",
    },
    { type: "chapter", id: "roadmap-rounds", title: "Settle the solution" },
    {
      type: "ask",
      questions: [
        {
          header: "Sign-in",
          question:
            "How should a client prove who it is? This decides the contract user-accounts defines.",
          options: [
            {
              label: "Session cookie (Recommended)",
              description: "Browsers send it for free; one store to keep",
            },
            { label: "Bearer token", description: "Suits scripts, but needs revocation" },
          ],
          answer: "Session cookie (Recommended)",
          recommended: true,
        },
        {
          header: "Sharing",
          question: "How should a note be shared? This decides what share-links ships.",
          options: [
            {
              label: "Read-only link (Recommended)",
              description: "Anyone with the link reads it; nothing to manage per user",
            },
            { label: "Grant to a user", description: "Finer control, but needs a grants table" },
          ],
          answer: "Read-only link (Recommended)",
          recommended: true,
        },
      ],
    },
    {
      type: "agent.done",
      id: "roadmap-research",
      report:
        "express-session 1.18 supports Express 4; its MemoryStore suits one process. node:crypto's scrypt hashes passwords with no dependency.",
    },
    { type: "file.create", path: ROADMAP, content: PARENT },
    {
      type: "file.create",
      path: ACCOUNTS,
      content: child(
        "User accounts",
        "Sign up and log in with a session cookie.",
        "Add express-session with its in-memory store, and user routes that hash passwords and start a session.",
        "Accounts and sessions",
        "`package.json`, `src/app.js`, `src/routes/users.js`, `src/middleware/require-user.js`, `test/users.test.js`",
      ),
    },
    {
      type: "file.create",
      path: OWNERSHIP,
      content: child(
        "Note ownership",
        "Each note belongs to the user who wrote it, and only they can read or change it.",
        "Guard the note routes with requireUser and check the owner on every read and change.",
        "Owner on every note",
        "`src/routes/notes.js`, `test/notes.test.js`",
      ),
    },
    {
      type: "file.create",
      path: LINKS,
      content: child(
        "Share links",
        "A read-only link to one note that works without signing in.",
        "Store a random token per shared note and serve it from a public route.",
        "Share tokens",
        "`src/routes/share.js`, `src/app.js`, `test/share.test.js`",
      ),
    },
    {
      type: "say",
      text: `Wrote ${ROADMAP} with three children in run order, and a plan for each beside it.`,
    },
    {
      type: "ask",
      questions: [
        {
          header: "Passwords",
          question: "How should passwords be hashed? This decides user-accounts' dependency.",
          options: [
            {
              label: "node:crypto scrypt (Recommended)",
              description: "Built in; no new dependency",
            },
            { label: "bcrypt", description: "Familiar, but a native dependency" },
          ],
          answer: "node:crypto scrypt (Recommended)",
          recommended: true,
        },
        {
          header: "Existing notes",
          question:
            "Who owns notes written before accounts exist? This decides note-ownership's migration.",
          options: [
            {
              label: "A seeded admin user (Recommended)",
              description: "Every note stays reachable; one account to hand over",
            },
            { label: "Delete them", description: "A clean start, but loses data" },
          ],
          answer: "A seeded admin user (Recommended)",
          recommended: true,
        },
      ],
    },
    {
      type: "file.modify",
      path: ACCOUNTS,
      edits: [
        {
          find: "## Decisions\n",
          replace: "## Decisions\n\n- Passwords: node:crypto scrypt (you)\n",
        },
        {
          find: "`test/users.test.js`.\n",
          replace:
            "`test/users.test.js`.\n\n- Add express-session to `package.json` and mount it with the user routes in `src/app.js`. `POST /users` and `POST /sessions` set a session; `requireUser` sets `req.user` or answers 401.\n\nVerification:\n\n- **Automated**: `node --test test/users.test.js`.\n",
        },
      ],
    },
    {
      type: "file.modify",
      path: OWNERSHIP,
      edits: [
        {
          find: "## Decisions\n",
          replace: "## Decisions\n\n- Existing notes: owned by a seeded admin user (you)\n",
        },
        {
          find: "`test/notes.test.js`.\n",
          replace:
            "`test/notes.test.js`.\n\n- Mount `requireUser` on `/notes`, set `ownerId` on create, and answer 404 for another user's note.\n\nVerification:\n\n- **Automated**: `node --test test/notes.test.js`.\n",
        },
      ],
    },
    {
      type: "file.modify",
      path: LINKS,
      edits: [
        {
          find: "`test/share.test.js`.\n",
          replace:
            "`test/share.test.js`.\n\n- `POST /notes/:id/share` returns a token; `GET /share/:token` returns the note.\n\nVerification:\n\n- **Automated**: `node --test test/share.test.js`.\n",
        },
      ],
    },
    {
      type: "say",
      text: "Recorded the password hashing and existing notes answers, and detailed each child's milestone with its verification.",
    },
    { type: "chapter", id: "roadmap-finish", title: "Finish" },
    {
      type: "ask",
      questions: [
        {
          header: "Finish",
          question:
            "No open questions remain. Defaults to confirm: in-memory session store for one process.",
          options: [
            { label: "Review and finalise", description: "A full review pass, then finalise" },
            { label: "Finalise", description: "Finalise without a review pass" },
            { label: "Continue planning", description: "Say what to change next" },
          ],
          answer: "Review and finalise",
          fixed: true,
          recommended: true,
        },
      ],
    },
    {
      type: "agent.start",
      id: "roadmap-reviewer",
      agent: "graft:reviewer",
      description: "Whole-roadmap review of the parent and every child",
      from: ROADMAP,
    },
    {
      type: "agent.start",
      id: "roadmap-adversarial",
      agent: "graft:adversarial-reviewer",
      description: "Whole-roadmap challenge of the split",
      from: ROADMAP,
    },
    {
      type: "agent.done",
      id: "roadmap-reviewer",
      report:
        "Proceed with one change: note-ownership guards all of /notes, so share-links' GET /share/:token must mount outside it. Every child records base main.",
    },
    {
      type: "agent.done",
      id: "roadmap-adversarial",
      report:
        "Proceed. Each child merges and tests on its own. Share tokens never expire and cannot be revoked; name it as a risk.",
    },
    {
      type: "file.modify",
      path: LINKS,
      edits: [
        {
          find: "`GET /share/:token` returns the note.",
          replace: "`GET /share/:token`, mounted outside `/notes`, returns the note.",
        },
      ],
    },
    {
      type: "file.modify",
      path: ROADMAP,
      edits: [
        {
          find: "## Edge cases and risks\n",
          replace:
            "## Edge cases and risks\n\n- Share tokens never expire and cannot be revoked; revoking is a later child.\n",
        },
      ],
    },
    {
      type: "say",
      text: "Both reviewers said proceed. Mounted share links outside /notes, and added unrevocable tokens as a risk.",
    },
    ...[ROADMAP, ACCOUNTS, OWNERSHIP, LINKS].map((path): Event => ({
      type: "file.modify",
      path,
      edits: [{ find: "status: draft", replace: "status: finalised" }],
    })),
    {
      type: "say",
      text: `Finalised ${ROADMAP} and its three children: accounts with sessions, then note ownership, then read-only share links. Default: in-memory session store for one process.`,
    },
    { type: "say", text: "Next step: /clear, then /graft:orchestrate note-sharing." },
    { type: "end" },
  ],
};

export default scenario;
