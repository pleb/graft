# Share Graft across a team

An **interstock** is your team's shared copy of Graft. When you update, Graft brings in the team's changes and keeps your personal customisations.

[Join a team](#join-a-team) · [Set up the team copy](#set-up-the-team-copy) · [Maintain the team copy](#maintain-the-team-copy) · [Choose a version](#choose-a-version)

## Join a team

Open the README in **your team's Graft repo**. Copy the command under **Install** and paste it into Claude Code.

Already using Graft? With your confirmation, the installer points your existing copy at the team repo for future updates.

## Set up the team copy

Only one person needs to set this up. You'll need the [install prerequisites](../README.md#install) and permission to create a GitHub repo for your team.

Paste this into Claude Code to create a team copy.

```text
Claude, install Graft https://raw.githubusercontent.com/pleb/graft/next/interstock.md
```

The prompt uses `next`. To start on a [different version](#choose-a-version), replace `next` in the URL with an available version name.

Share a link to the new repo's README so your team can [install Graft](#join-a-team).

## Maintain the team copy

Start Claude Code in the interstock repo to run [`/graft:update`](./commands.md#graftupdate) or [`/graft:modify`](./commands.md#graftmodify) on the team copy. In your project, both commands apply to your personal copy.

### Bring in updates

Run `/graft:update` to open a pull request with the latest changes from Graft. Review it and **create a merge commit**. Squashing or rebasing can bring back the same conflicts on the next update.

Once merged, everyone can run `/graft:update` in their projects to get the changes.

### Change how the team's Graft works

![Start Claude Code in your project to change your private copy or in the interstock repo to change Graft for your team. After approval and review, Graft records personal changes in MODS.md and pushes them to your repo. Shared changes go in INTERSTOCK-MODS.md and a pull request. After it merges, teammates run /graft:update.](./assets/customise-team.svg)

For example, ask Graft to add a rollback milestone to your team’s plans.

```text
/graft:modify When a plan includes a database migration, add a rollback milestone.
```

Review and merge the pull request as you would for an update.

### Publish the simulator

A repo admin can publish the team's [simulator](https://pleb.github.io/graft/) to GitHub Pages during setup or later with `/graft:update` in the interstock repo.

**A private repo can have a public simulator.** Graft asks before publishing it publicly. See [how Graft checks visibility](../interstock.md#publish-the-simulator).

## Choose a version

To try a different version, give its name to `/graft:update`. Your team repo can offer several versions at once.

| Version       | When to use it                                                  | Example              |
| ------------- | --------------------------------------------------------------- | -------------------- |
| `v1`, `v2`, … | Follow a numbered release and get updates for it.               | `/graft:update v2`   |
| `next`        | Try features before they're released. They can change or break. | `/graft:update next` |

For example, your team could stay on `v1` while a few people try `next`. When `v2` ships, the team can move to it together.

### Change versions

1. In the interstock repo, run `/graft:update` with the version you want. Graft shows what will change and asks before switching.
2. Merge any update PR with a merge commit. If Graft opens a staging PR, run `/graft:update` again after merging it to finish the upgrade.
3. In your project, run the same version command, then `/reload-plugins`. Teammates can do the same once the team repo has that version.

**Numbered releases** become the team repo's default. Graft upgrades one release at a time. Running `/graft:update` without a name offers the next available release.

**Trying `next`** leaves the team's default unchanged. Graft creates the `next` branch directly if it's new. Only teammates who ask for `next` switch to it.

<details>
<summary>Moving from next to a numbered release</summary>

Run `/graft:update` in the interstock repo. Choose **Move to** when Graft offers a release that includes the changes you're testing. Staying on `next` can take you past that release.

If Graft opens a PR for changes from `main`, merge it with a merge commit and run the command again. Graft creates the release branch directly or opens a PR if it already exists. Once the team copy is ready, repeat the move in your project.

</details>

<details>
<summary>Trying next from main</summary>

Update the team copy and your own copy first, then run `/reload-plugins` in your project. Follow the [steps above](#change-versions) with `/graft:update next`. Move your own copy straight after the team copy so you can keep maintaining it.

Once `next` is past `v1`, [upgrade to a numbered release first](./commands.md#following-next).

</details>

### Go back from `next`

<details>
<summary>Return the team copy to its previous version</summary>

If you started from a numbered release, run `/graft:update` with its name in the interstock repo, for example `/graft:update v1`. If your copy has moved past that release and the old branch still exists, Graft gives you [commands to switch back](./commands.md#going-back).

If you started from `main`, make sure the interstock repo has no uncommitted changes. Open Claude Code there and paste this prompt.

```text
Undo the Graft upgrade in this clone by following the Undo section of its agent-upgrade.md.
```

The clone returns to `main`. The team repo keeps `next` and its changes for later. Anyone who switched to `next`, including you, can [undo the upgrade in their own copy](./troubleshooting.md#go-back-after-an-upgrade).

</details>
