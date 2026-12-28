# ac-teams

Persistent agent teams for [Pi](https://github.com/earendil-works/pi): shared tasks, searchable messages, and optional Git worktrees. Teammates stay alive between assignments and can resume their native Pi sessions after stopping. No workflow engine or background service.

## Install

Requires Linux, Node 22.19 or newer, and an authenticated Pi. Interactive teams also require `tmux` on `PATH`. Tested with Pi 1.4.0, 1.5.0, and 1.11.0, and Pi-Bolt 1.7.3.

```sh
pi install npm:ac-teams
```

Restart Pi after installation or updates.

Use Pi's `/trust` command to save approval for each project directory before launching teammates there; headless children cannot answer the initial trust prompt.

## Use it

Use `team_task` for substantial solo work as well as team deliverables. Agents receive guidance to plan multi-step work, start tasks before working, and complete them after verification. Simple tasks need no list. `dependencies` requires verified outputs before start and finish; `completionDependencies` allows grounded work from an agreed interface or usable intermediate output while still requiring upstream completion before acceptance. Both support batch `@key` references. See [task rules](docs/usage.md#track-progress-separately-from-ownership).

Your Pi session is the root; its child agents are teammates. Ask Pi to delegate a bounded assignment, for example:

> Launch a teammate to review src/parser.ts without editing, and have it send findings back to me.

| Tool | Purpose |
| --- | --- |
| `team_agent` | Launch, inspect, stop, and resume teammates; manage limits and worktrees |
| `team_task` | Plan solo or team work, create tasks in batches, and track ownership and dependencies |
| `team_message` | Send notifications and read or search team history |
| `team_config` | Read worker extension inventory and save an approved configuration |

`/teams` or `/teams panel` opens Tasks, Teammates, and Board. `/teams teammate <name-or-id>` opens a teammate directly; subcommands and teammate names autocomplete. Use the task graph or list, send feedback, and open a teammate's full live Pi session.

The task summary sits above the input. The agent selector sits below the input, above your existing footer, and shows descriptive names, models, and context usage. ac-teams publishes a compact team status without replacing the footer or editor supplied by other extensions. `/teams config display` toggles these displays independently. `/teams config` starts a conversation with Pi to configure lean worker extension presets, without editing files or navigating a wizard. A worker can only retain or remove extensions already loaded by its parent; it cannot add installed-but-unloaded or child-directory extensions. See [worker configuration](docs/operations.md#configure-lean-workers-without-adding-extensions).

From an empty editor, press Down to select the team row, then Enter to open a teammate. A red **Needs input** label marks a teammate with an open question. Ctrl+Shift+Left returns to Main without stopping the teammate or dismissing its question. `/teams stop` stops every sub teammate; main teammates keep running. `/teams join` and `/teams leave` add this session to another team or take it out.

Use `/teams reload` in the main teammate hosting the coordinator to refresh the team. Running tools finish before teammates pause. Pi submits queued input and editor text first.

The main teammate reloads, automatically rejoins, and resumes paused work in the same sessions. Cancel while waiting to leave the team running.

In a teammate, the command refreshes only that teammate. Ordinary `/reload` keeps Pi's existing behavior.

Another extension that restarts the Pi process on the same session (for example to free memory) can emit `ac-teams:prepare-restart` on `pi.events` with `{ ctx }`. ac-teams sets `reply` on that object to a promise. It resolves once the team is paused like `/teams reload`, and rejects if preparation is cancelled or fails. The next process on that session then rejoins and resumes the team without asking.

Defaults allow up to **10 live sub teammates** and **two levels of delegation**. Use the fewest useful agents.

## Know the boundaries

- Teammates share your filesystem access unless launched with [enforced access](docs/access.md), an opt-in Docker sandbox that needs Docker and a locally built teammate image. All teammates can read all team messages, including direct messages.
- Limits cover only `team_agent`, not other delegation tools. Coordinate shared-file edits with file or section ownership, current-content checks, and no blind overwrites. Serialize overlapping edits or use separate worktrees when needed.
- Stop retains tasks, sessions, and worktrees. Worktree deletion is explicit and requires clean, integrated work.

See the [operations guide](docs/operations.md) for recovery guarantees, storage, and the Pi dependency security advisory.

## Guides

- [Usage](docs/usage.md): tool actions, task rules, messages, and companion tools
- [Operations](docs/operations.md): limits, stop/resume, worktrees, and security
- [Enforced access](docs/access.md): Docker-enforced read/write grants, outbound proxy and destination policy, and setup
- [Development](docs/development.md): source setup, verification, and publishing

## License

[MIT](LICENSE).
