# Agent instructions

In skills and agents, state each instruction once per file, without its reason unless the reason changes what the model does.

`docs/assets/flow.svg` draws `skills/research`, `skills/plan`, `skills/roadmap`, `skills/orchestrate`, `skills/execute`, `skills/yolo`, `skills/pr` and their agents. `docs/assets/update.svg` draws `agent-install.md`, `skills/update`, `skills/modify` and `skills/tune`.

When a change or merge alters what a graphic shows, update the graphic, its `<desc>` and its alt text in `README.md` in the same change. Show names and roles only, not conditions.

Match the existing style and palette, keep the 830px width (grow taller, not wider), keep text at least 14px and inside its box, and check that it reads on light and dark backgrounds. Keep preview files and screenshots outside the repo.

The `README.md` explains how graft works and what it does.

When the README's simulator link changes, update `interstock.md` step 3 to match.

Name Vitest tests `*.spec.ts`. `*.test.ts` and `*.test.tsx` are for `claude plugin test`, which runs every such file under the repo.

When this clone's `origin` is `pleb/graft` (`git remote get-url origin`), test changes to skills and agents as `CONTRIBUTING.md` describes.

A version is a branch named `next` or matching `v[1-9][0-9]*`. A clone follows the version its checked-out branch is named after.

When this clone's `origin` is `pleb/graft`, a breaking change goes to `next`, never to a numbered version, with an entry in `agent-upgrade.md` in the same change. A change is breaking when it removes a setting, command or argument, or changes a default.

When a change alters what a scenario in `site/sim/scenarios/` shows, update the scenario in the same change and make `npm run test:site` pass. This applies when this clone's `origin` is `pleb/graft`, or is the `owner/repo` that `INTERSTOCK-MODS.md` names and `gh variable get GRAFT_SIMULATOR -R <owner>/<repo>` reads `publish`.

When merging, move settings and commands a clone added to the README:

- A setting from the README's settings table goes in `docs/settings.md` under the `##` section for its command: a ``### `skill.name` `` heading, a summary paragraph, then one single-line bullet per value. Exactly one bullet reads ``- `value` (default): what it does.``; the rest read ``- `value`: what it does.``
- If the setting only applies when another is set, the summary's last sentence is ``Applies only when `other.key` is `value`.`` in that wording.
- A free-text setting has the single bullet ``- Any text (default: `<value>`)``.
- A command from the README's command list goes in `docs/commands.md` as a `### /graft:name` section under the `##` group it belongs to, with a link to it in the list at the top. Add it to `docs/assets/commands.svg`, its `<desc>` and its alt text too.

When merging, a row a clone added to `skills/common.md`'s settings table goes in `skills/settings-catalog.md`.
