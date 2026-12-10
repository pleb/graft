# Customise Graft

`/graft:modify` changes your copy of Graft from a description in plain words. Each section below is a change you can make, with a prompt to paste into Claude Code. Edit a prompt to fit before you run it.

## Raise PRs automatically only in yolo

Graft raises a PR at the end of orchestrate and execute unless you say not to.

```text
/graft:modify Only /graft:yolo raises a PR without being asked. /graft:orchestrate and /graft:execute raise one only when the plan or I ask for it.
```

## Never run Manual checks

The agent runs every Manual check it can and lists the rest in Report.

```text
/graft:modify The agent never runs a plan's Manual checks. It runs only Automated checks, such as tests, and lists every Manual check in Report.
```

## Leave some Manual checks to me

The agent runs every Manual check it can, including ones you may want to do yourself.

```text
/graft:modify The agent runs the Manual checks it can, except those that meet any of these conditions, which it lists in Report:
- <condition>
- The check writes to a shared database
- The check sends email or messages to real people
```

## Pause for Manual checks

Graft carries on to the next milestone and lists the Manual checks left for you in Report.

```text
/graft:modify After each milestone with Manual checks left for me, pause until I report the result.
```

## Start the diff file list flat

New `/graft:diff` pages start with the file list as a tree.

```text
/graft:modify New /graft:diff pages start with the flat file list.
```
