## Settings

Code reads this file; skills and agents only edit it.

<!-- oxfmt-ignore -->
| Key | Values | Default | Shown when | What it does |
| --- | --- | --- | --- | --- |
| `common.reviewerModel` | `fable`, `sonnet` | opus | | The model the reviewer agents use when the command doesn't name one. |
| `common.routineQuestions` | `auto` | ask | | Small housekeeping questions a skill marks (routine), such as whether to gitignore `.claude/graft/`. With `auto`, skills pick the recommended answer and tell you which. |
| `plan.outsideRepoPlans` | `always`, `here`, `never` | ask | | Where `/graft:plan` and `/graft:research` save their files when you run them outside a repo without naming a file. `always` uses `~/.my-graft/.claude/graft/` without asking; `here` uses the cwd's `.claude/graft/` and lets `/graft:research`, `/graft:plan`, `/graft:roadmap`, `/graft:execute`, `/graft:orchestrate` and `/graft:yolo` work across the repos under the cwd (set it in the cwd's `.claude/graft-settings.json`); `never` stops. |
| `plan.questionsPerRound` | `1`, `2`, `4` | 3 | | The most questions `/graft:plan` and `/graft:research` ask at once. |
| `plan.finishQuestion` | `skip` | ask | | The last question `/graft:plan` and `/graft:research` ask before they wrap up. With `skip`, plan takes the recommended option and lists its `(default)` decisions in its report, and research concludes once its findings answer the question. |
| `plan.clearQuestions` | `default` | ask | | Plan questions that carry a recommendation. With `default`, plan records the recommendation as a `(default)` decision instead of asking, but still asks when the question touches a risky part, its options differ only in naming or wording, or it is about allowing a check with an external effect. |
| `roadmap.publish` | `github` | local | | Where `/graft:roadmap` puts its plans when the command doesn't say. With `github`, it also publishes them as a parent issue (an issue you name, or a new one) with one sub-issue per child, linked by blocked-by; the plan files stay the source, and `/graft:orchestrate` closes each child's issue once its PRs merge. |
| `research.artifact` | `true` | false | | With `true`, `/graft:research` also publishes its report as a private claude.ai artifact. |
| `research.uncommittedChanges` | `always`, `never` | ask | | What `/graft:research` experiments run on when you have uncommitted changes. `always` runs them on your changes; `never` runs them on the last commit (`HEAD`). |
| `research.steer` | `auto` | ask | | Which leads `/graft:research` follows after each round of agents. With `auto`, it follows the ones it recommends without asking. |
| `orchestrate.finishedPlan` | `archive`, `delete` | leave | | What happens to a finished Graft plan that git doesn't track and that isn't already archived in `~/.my-graft`. `archive` moves it to `~/.my-graft/.claude/graft/plans/<repo>/<plan>.md`; `delete` deletes it. |
| `diff.comments` | `auto` | batch | | How `/graft:diff` handles your comments when the command doesn't name a mode. With `auto`, it applies each comment as it arrives and republishes. |
| `pr.state` | `ready` | draft | | The state `/graft:pr` opens a new PR in when the command doesn't name one. |
| `update.mode` | `auto` | ask | | Whether `/graft:update` asks before merging when the command doesn't name a mode. With `auto`, it merges straight away. |
| `update.notify` | `daily`, `sha`, `persistent`, `off` | session | | When Graft tells you your clone is behind upstream. `daily` tells you at most once a day, `sha` once per new upstream commit, `persistent` as a status line until you update, and `off` never, with no check. A new version of Graft gets one notice of its own, unless this is `off`. Only the top-level value counts; per-repo and path overrides don't apply. |
