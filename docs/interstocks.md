# Share Graft across a team

An **interstock** is your team's shared copy of Graft. When you update, Graft brings in the team's changes and keeps your personal customisations.

[Join a team](#join-a-team) · [Set up the team copy](#set-up-the-team-copy) · [Maintain the team copy](#maintain-the-team-copy)

## Join a team

Open the README in **your team's Graft repo**. Copy the command under **Install** and paste it into Claude Code.

Already using Graft? With your confirmation, the installer points your existing copy at the team repo for future updates.

## Set up the team copy

Only one person needs to set this up. You'll need the [install prerequisites](../README.md#install) and permission to create a GitHub repo for your team.

Paste this into Claude Code to create a team copy.

```text
Claude, install Graft https://raw.githubusercontent.com/pleb/graft/next/interstock.md
```

Share a link to the new repo's README so your team can [install Graft](#join-a-team).

## Maintain the team copy

Start Claude Code in the interstock repo to run [`/graft:update`](./commands.md#graftupdate) or [`/graft:modify`](./commands.md#graftmodify) on the team copy. In your project, both commands apply to your personal copy.

### Bring in updates

Run `/graft:update` to open a pull request with the latest changes from Graft. Review it and **create a merge commit**. Squashing or rebasing can bring back the same conflicts on the next update.

Once merged, everyone can run `/graft:update` in their projects to get the changes.

### Change how the team's Graft works

Describe the change you want in the interstock repo.

```text
/graft:modify When a plan includes a database migration, add a rollback milestone.
```

Review and merge the pull request as you would for an update.

### Upgrade to a new version

Upgrade the team copy first, then your own. If your team follows `next`, see [Move from `next`](#move-from-next).

<details>
<summary>Upgrade through a staging branch</summary>

1. In the interstock repo, run `/graft:update` and accept the upgrade.
2. Merge the staging PR with a merge commit. Run `/graft:update` again to make the new version the default.
3. In your project, run `/graft:update` before making more team changes. Teammates can upgrade the next time they update.

</details>

### Test the next version

You can [try `next`](./commands.md#following-next) with your team's changes while everyone else stays on the current version. The team's default branch stays the same.

<details>
<summary>Start testing from a numbered version or main</summary>

1. In the interstock repo, run `/graft:update`. Merge any update PR with a merge commit.
2. If you're on `main`, run `/graft:update` and then `/reload-plugins` in your project.
3. In the interstock repo, run `/graft:update next`. From `main`, choose which changes to keep. From a numbered version, all changes come with you. Graft pushes the new branch without a PR.
4. In your project, immediately run `/graft:update next`, then `/reload-plugins`. You can't maintain the team's `next` branch while your copy is on `main`.

Teammates who want to join can run `/graft:update`, `/reload-plugins` and `/graft:update next` in their projects.

While testing, merge team PRs into `next`, then update your own copy. If the team's `main` needs a change, ask someone still on `main` to run `/graft:modify`.

</details>

### Move from `next`

<details>
<summary>Switch to a released version</summary>

1. In the interstock repo, run `/graft:update` and choose **Move to** the released version. If Graft opens a PR for [changes from main](./commands.md#following-next), merge it with a merge commit and run the command again.
2. Graft makes the release branch the default. If the branch already exists, merge the PR with a merge commit. Otherwise, Graft creates the branch directly.
3. In your project, run `/graft:update`, choose the same version and run `/reload-plugins`.

</details>

### Go back from `next`

<details>
<summary>Return the team copy to its previous version</summary>

If you started from a numbered version, see [Going back](./commands.md#going-back).

If you started from `main`, make sure the interstock repo has no uncommitted changes. Open Claude Code there and paste this prompt.

```text
Undo the Graft upgrade in this clone by following the Undo section of its agent-upgrade.md.
```

The clone returns to `main`. The team repo keeps `next` and its changes for later. Anyone who switched to `next`, including you, can [undo the upgrade in their own copy](./troubleshooting.md#go-back-after-an-upgrade).

</details>

### Publish the simulator

A repo admin can publish the team's [simulator](https://pleb.github.io/graft/) to GitHub Pages during setup or later with `/graft:update` in the interstock repo.

**A private repo can have a public simulator.** Graft asks before publishing it publicly. See [how Graft checks visibility](../interstock.md#publish-the-simulator).
