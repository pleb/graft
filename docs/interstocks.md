# Share Graft across a team

An interstock is your team's copy of Graft. It receives updates from Graft and passes them on to each person's private copy.

The name comes from horticulture, where an interstock is the middle piece of a double graft. Yours sits between `pleb/graft` and your team.

- To use a copy your team already has, go to [Join a team](#join-a-team).
- To create one, go to [Set up the team copy](#set-up-the-team-copy).
- To look after one, go to [Maintain the team copy](#maintain-the-team-copy).

## Set up the team copy

One person does this once. They need git, Node 24 or later and the GitHub CLI, as for [installing Graft](../README.md#install), and permission to create a repo for the team.

This creates a public or private GitHub repo and clones it to your machine. Graft asks for the repo's name, its visibility and where to put the clone. It also asks whether to [publish the simulator](#publish-the-simulator).

```text
Claude, install Graft https://raw.githubusercontent.com/pleb/graft/v1/interstock.md
```

The team copy follows the version in that link, `v1`. It gets updates to that version until you [upgrade it](#upgrade-to-a-new-version).

Graft finishes by giving you the install command for your colleagues and offering to switch your own Graft to the team copy. [Create an interstock](../interstock.md) has every step it follows.

## Join a team

Open the README in your team's Graft repo and paste the command under its Install heading into Claude Code. That command names your team's repo. Don't use the setup prompt above, which creates another team copy.

You get your own private copy, which receives updates from the team copy when you run [`/graft:update`](./commands.md#graftupdate). Mods (changes you make with [`/graft:modify`](./commands.md#graftmodify)) go to your copy and don't change the team's.

If you already have Graft, use the same command. Graft keeps your copy and asks which repo it should get updates from. Choose the team repo, then run `/graft:update` to bring in the team's changes.

If the team repo is private, you need read access to it. Run `gh auth setup-git` in a terminal so git can use your GitHub sign-in.

## Maintain the team copy

A caretaker keeps the team copy current. Start Claude Code in your clone of the team repo, not in `~/.my-graft`, then run the commands below. Graft works on the clone you're in and tells you which one it is.

In that clone, `/graft:update` and `/graft:modify` raise a pull request instead of pushing straight to the repo as they do in your own copy. Colleagues can get a change once its pull request is merged.

### Bring in updates

This merges the latest Graft for the version the team copy follows, and keeps the team's mods. It also keeps the team copy in line with [`interstock.md`](../interstock.md).

```text
/graft:update
```

Merge its pull request with a merge commit. A squash or rebase merge drops Graft's history, and the next update brings the same conflicts back. The repo has to allow merge commits.

### Upgrade to a new version

When a newer version is out, `/graft:update` in the team clone shows what it changes and asks before it upgrades the team copy.

If the team repo has a `next` branch, the new version is made from that; see [Move from `next`](#move-from-next). Otherwise, it takes at least two runs:

1. The first run raises a pull request into a staging branch named after the new version, such as `v1-staging` for `v1`. Merge it with a merge commit.
2. After the merge, run `/graft:update` in the team clone again. Graft creates the version's branch, such as `v1`, and makes it the repo's default.

Colleagues are offered the new version once that branch exists, when they next run `/graft:update`. Upgrade your own copy then too, by running `/graft:update` outside the team clone. Graft won't update the team clone while your own copy is on an older version. The old version's branch stays in the repo. Each version's upgrade steps are in its [`agent-upgrade.md`](../agent-upgrade.md).

### Test the next version

You can test the version being prepared, with the team's mods, while colleagues stay where they are. Read [Following `next`](./commands.md#following-next) first.

Move the team copy, then your own. From `main`:

1. In the team clone, run `/graft:update` and merge its pull request with a merge commit.
2. Outside the team clone, run `/graft:update`, then `/reload-plugins`.
3. In the team clone, run `/graft:update next` and pick which of the team's mods to bring. Graft pushes a `next` branch to the team repo without a pull request. `main` stays the default branch.
4. Straight after, outside the team clone, run `/graft:update next`, then `/reload-plugins`. While your own copy is on `main`, Graft can't work on a team clone that is on `next`.

From a numbered version, start at step 3 if the team copy has the latest of that version. If it doesn't, do step 1 first. Do step 4 once the team repo has a `next` branch. All the team's mods come along, and the default branch doesn't change.

A colleague who wants to test runs `/graft:update`, `/reload-plugins`, then `/graft:update next` for their own copy.

While you test, `/graft:update` and `/graft:modify` in the team clone raise their pull requests into `next`. Merge each one, then run `/graft:update` for your own copy.

`/graft:modify` won't work on the team's `main` while your own copy is on `next`. A colleague still on `main` can make that change.

### Move from `next`

When the new version is out, move the team copy first, then your own:

1. In the team clone, run `/graft:update` and choose **Move to** the version. If the team's `main` has changed since the team copy left it, Graft raises [a pull request for those changes](./commands.md#following-next) first. Merge it with a merge commit, then run `/graft:update` again.
2. Outside the team clone, run `/graft:update`, choose **Move to** the same version, then run `/reload-plugins`.

When the team repo doesn't have the version's branch yet, Graft pushes it without a pull request. When it does, the move is a pull request into that branch. Merge it with a merge commit before step 2. Either way, the version's branch becomes the default straight away, and colleagues are offered the version when they next run `/graft:update`.

### Go back from `next`

If the team copy joined `next` from `main`, you can take it back. Check that the team clone has no uncommitted changes, then ask Claude in that clone:

```text
Undo the Graft upgrade in this clone by following the Undo section of its agent-upgrade.md.
```

Graft switches the clone to `main`, which is still the team repo's default branch. Colleagues on `main` don't need to do anything.

Everyone who moved their own copy to `next`, you included, stays there until they [undo the upgrade in it](./troubleshooting.md#go-back-after-an-upgrade).

The `next` branch stays in the team repo, with the changes merged into it. If you move the team copy to `next` or `v1` later, Graft starts from that branch.

The same prompt takes back a team copy that upgraded from `main` to `v1`, and makes `main` the default branch again. While the team repo has a `v1` branch, colleagues on `main` are still offered `v1`, and can choose to stay. If the team copy joined `next` from a numbered version, see [Going back](./commands.md#going-back).

### Change how the team's Graft works

Describe the change in the team clone:

```text
/graft:modify when a plan touches a database, add a rollback milestone
```

The team copy records its mods in `INTERSTOCK-MODS.md`. Each person's copy records its own in `MODS.md`. Graft uses both to keep the team's changes and yours when it merges an update.

### Publish the simulator

The [simulator](https://pleb.github.io/graft/) shows Graft at work in a browser. Setup offers to publish the team copy's version to the team repo's GitHub Pages.

To publish it later, ask for it when you run `/graft:update` in the team clone, or ask Claude to follow [Publish the simulator](../interstock.md#publish-the-simulator). You need to be an admin of the repo.

For a private repo, GitHub Pages needs a paid plan. The site is public on Pro and Team. A private site needs an organisation on Enterprise Cloud that allows them. Graft warns you and asks before it publishes a private repo's simulator publicly.

Once it's published, changes to the team copy keep the simulator's scenarios current.

Back to the [README](../README.md).
