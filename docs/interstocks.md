# Share Graft across a team

An **interstock** is your team's shared copy of Graft. Your team can review updates and add its own changes before anyone installs them. Each person keeps a private copy with their own customisations.

[Join a team](#join-a-team) · [Set up the team copy](#set-up-the-team-copy) · [Maintain the team copy](#maintain-the-team-copy)

## Join a team

1. Open **Install** in the README of **your team's Graft repo**. For a private repo, make sure you have read access and run `gh auth setup-git` in a terminal first.
2. Paste the team's install command into Claude Code.
3. If you already use Graft, choose the team repo as your update source. Run `/graft:update` to bring the team's changes into your existing copy.

## Set up the team copy

One person does this once. You'll need the [install prerequisites](../README.md#install) and permission to create a GitHub repo for your team.

Paste this into Claude Code to create a team copy that follows `v1`.

```text
Claude, install Graft https://raw.githubusercontent.com/pleb/graft/v1/interstock.md
```

Choose the repo name, visibility, where to clone it and whether to [publish the simulator](#publish-the-simulator). Graft offers to switch your own copy to the team repo.

**Share the install command Graft gives you** with your team. You can also send them the new repo's README.

## Maintain the team copy

Where you start Claude Code determines which copy you change.

| Start Claude Code | `/graft:update`              | `/graft:modify`               |
| ----------------- | ---------------------------- | ----------------------------- |
| In the team clone | Bring in updates from Graft  | Propose a change for everyone |
| In your project   | Bring in merged team changes | Customise your private copy   |

### Bring in updates

1. Run [`/graft:update`](./commands.md#graftupdate) in the team clone. Graft opens a pull request that keeps your team's changes.
2. Review the PR and **create a merge commit**. Enable merge commits in the repo if needed. Squashing or rebasing can bring back the same conflicts on the next update.
3. Once merged, everyone can run `/graft:update` in their own projects.

### Change how the team's Graft works

In the team clone, describe the change you want.

```text
/graft:modify When a plan includes a database migration, add a rollback milestone.
```

Review and merge the PR as you would for an update. Graft tracks shared changes in `INTERSTOCK-MODS.md` and personal changes in `MODS.md` so it can keep both during updates.

### Upgrade to a new version

Upgrade the team copy first, then your own. If the team repo already has a `next` branch, follow [Move from `next`](#move-from-next).

1. In the team clone, run `/graft:update` and review what changes in the new version. If you accept, Graft opens a PR into a staging branch such as `v1-staging`.
2. Merge the PR with a merge commit. Run `/graft:update` in the team clone again to create the version branch and make it the default.
3. In your project, run `/graft:update` to upgrade your own copy before you maintain the team copy again. Your teammates get the same offer the next time they update.

### Test the next version

You can [try `next`](./commands.md#following-next) with your team's changes while everyone else stays on the current version. The team's default branch stays the same.

<details>
<summary>Start testing from a numbered version or main</summary>

1. Bring the team clone up to date with `/graft:update`. Merge any update PR with a merge commit.
2. If you're on `main`, run `/graft:update` and then `/reload-plugins` in your project.
3. In the team clone, run `/graft:update next`. From `main`, choose which changes to keep. From a numbered version, all changes come with you. Graft pushes the new branch without a PR.
4. In your project, immediately run `/graft:update next`, then `/reload-plugins`. You can't maintain the team's `next` branch while your copy is on `main`.

Teammates who want to join can run `/graft:update`, `/reload-plugins` and `/graft:update next` in their projects.

While testing, merge team PRs into `next`, then update your own copy. If the team's `main` needs a change, ask someone still on `main` to run `/graft:modify`.

</details>

### Move from `next`

<details>
<summary>Switch to a released version</summary>

1. In the team clone, run `/graft:update` and choose **Move to** the released version. If Graft opens a PR for [changes from main](./commands.md#following-next), merge it with a merge commit and run the command again.
2. Graft makes the release branch the default. It pushes a new branch directly. If the branch already exists, merge the PR into it with a merge commit.
3. In your project, run `/graft:update`, choose the same version and run `/reload-plugins`.

</details>

### Go back from `next`

<details>
<summary>Return the team copy to its previous version</summary>

If you started from a numbered version, see [Going back](./commands.md#going-back).

If you started from `main`, make sure the team clone has no uncommitted changes. In that clone, ask Claude to undo the upgrade.

```text
Undo the Graft upgrade in this clone by following the Undo section of its agent-upgrade.md.
```

The clone returns to `main`. The team repo keeps `next` and its changes for later. Anyone who switched to `next`, including you, can [undo the upgrade in their own copy](./troubleshooting.md#go-back-after-an-upgrade).

The same prompt reverses an upgrade from `main` to `v1` and restores `main` as the default. While the `v1` branch exists, teammates can still choose it when they update.

</details>

### Publish the simulator

A repo admin can publish the team's [simulator](https://pleb.github.io/graft/) to GitHub Pages during setup or ask for it later when running `/graft:update` in the team clone.

**A private repo can have a public simulator.** Graft asks before publishing it publicly. See [Publish the simulator](../interstock.md#publish-the-simulator) for setup and visibility checks.
