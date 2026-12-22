# Customise Graft

Prompts for common changes to your copy of Graft. Each section says what Graft does now and gives a [`/graft:modify`](./commands.md#graftmodify) prompt that changes it. Edit the prompt to fit, then paste it into Claude Code.

Manual checks are the hands-on checks a plan lists, such as trying a page in a browser. Any check that affects something outside the repo, such as sending a message, runs only with your permission.

## Raise PRs automatically only in yolo

Graft raises a PR at the end of orchestrate and execute unless you say not to.

```text
/graft:modify Only /graft:yolo raises a PR without being asked. /graft:orchestrate and /graft:execute raise one only when the plan or I ask for it. PRs, including one from a direct /graft:pr, get screenshots only when I ask for them.
```

## Never run Manual checks

The agent runs every Manual check it can and may, and lists the rest in its report.

```text
/graft:modify The agent never runs a plan's Manual checks. It runs only Automated checks, such as tests, and lists every Manual check in Report.
```

## Leave some Manual checks to me

The agent runs every Manual check it can and may, including ones you may want to do yourself.

```text
/graft:modify The agent runs the Manual checks it can, except those that meet any of these conditions, which it lists in Report:
- <condition>
- The check writes to a shared database
- The check sends email or messages to real people
```

## Pause for Manual checks

Graft doesn't pause for Manual checks. It lists the ones left for you in its report.

```text
/graft:modify After each milestone with Manual checks left for me, pause until I report the result. /graft:yolo doesn't pause; it lists those checks in Report.
```

## Start the diff file list flat

New `/graft:diff` pages start with the file list as a tree.

```text
/graft:modify New /graft:diff pages start with the flat file list.
```
