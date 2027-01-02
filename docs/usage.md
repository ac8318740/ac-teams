# Use ac-teams

ac-teams provides three tools for planning and tracking solo and delegated work. Your Pi session is a main teammate; the agents it launches are sub teammates, unless it launches another main teammate. The first main teammate opens coordination state on the first team request. See [main teammates](#main-teammates-share-one-team) for adding more.

| Tool | Actions | Main rule |
| --- | --- | --- |
| `team_agent` | `launch`, `list`, `status`, `stop`, `resume`, `limits`, `cleanup` | A parent controls its descendants, not peers or ancestors |
| `team_task` | `create`, `list`, `read`, `edit`, `claim`, `start`, `release`, `complete`, `reopen` | Claim reserves work; dependencies gate starting, not ownership |
| `team_message` | `send`, `history`, `search`, `watch`, `unwatch`, `wait` | Routing selects who is notified, not who can read |

In interactive Pi, `/teams` or `/teams panel` opens the team panel. `/teams teammate <name-or-id>` opens a live teammate directly; autocomplete suggests subcommands and teammate names. You can also enter an exact teammate ID. Headless roots retain the status listing. `/teams stop` stops every sub teammate; main teammates keep running. `/teams join` and `/teams leave` change which team this session belongs to. See [operations](operations.md) for limits, recovery, and worktree cleanup.

## Navigate without stopping teammates

The agent selector sits below the input editor, above the existing footer. It shows each teammate's name, state, model display name, and context usage. It keeps Main pinned and shows at most five rows, including an overflow indicator when needed. A finished assignment leaves its teammate idle and selectable.

A red **Needs input** label beside a teammate's name marks an open question. Open that teammate's Pi session to answer it. Ctrl+Shift+Left returns to Main without dismissing the question.

Each main teammate's pane reports one status for its whole subtree, so a main teammate never looks done while its sub teammates work:

1. **Blocked** when the main or any teammate below it has an open question
2. **Working** when the main or any teammate below it is working or starting
3. Otherwise Pi's own status, such as done or idle

A final reply from the main does not change this. Another main's teammates do not count. Watch registration alone does not mark work active. Closing or disconnecting clears this session's signals; reconnecting restores them from team state.

The status reaches the terminal two ways. Terminals that read Pi's program status (OSC 7501), such as Herdr App on Herdr Core, get it through that report. Herdr TUI gets it through its Pi integration and the question adapter. Teammates do not write another session's pane directly.

Context shows Pi's reported token estimate, window size, and percentage, for example `Claude Opus 4.6 · 48k / 200k (24%)`. Reports refresh about once a second when they change. Unknown usage stays marked unknown, not zero. Stopped teammates retain their last report. These are context estimates, not billing totals.

- Press Down from an empty editor to focus Main in the agent selector. Up/Down select teammates; Enter opens the selected live session; Esc returns to editing.
- Selecting another main teammate focuses its Herdr pane, including its tab and workspace. In Herdr App, it shows that main's tab; when Herdr App runs on another computer, this needs an ACStack `herdr-link` with the `focus` command on both sides. Without it, ac-teams names the terminal to Ctrl-click. A main that was already running when ac-teams was updated can be found after it restarts. Outside Herdr, ac-teams asks you to open that main's terminal manually.
- Ctrl+Shift+Left returns from a teammate or joined main to Main. Switching preserves the process, session, and draft. Returning does not stop it.
- `/teams` opens three tabs. Tab moves between Tasks, Teammates, and Board; Esc closes the panel. Lowercase h/j/k/l mirror Left/Down/Up/Right outside text inputs. Right opens list details; Left returns. Page Up/Down move a viewport of entries or scroll details.
    - **Tasks:** Opens as a list by default. G toggles graph/list; reopening `/teams` remembers that choice within the current Pi instance (not across reloads or restarts). Graphs are built only when displayed. Arrow keys select tasks, and Enter shows full details. **Shift+J** opens Go to task: enter a task number and press Enter to select it in either view. Invalid or missing numbers show an error; Esc cancels.
        - Small graphs show the whole map when it fits with readable titles. Dense graphs open in **Focus**, with three labeled, accent-colored sections: Prerequisites, Focused task, and Dependents. The selected box stays at the same top-left position as selection changes; resizing may move that anchor. Neighbor titles wrap, and each neighbor section shows complete boxes or an explicit remaining count. The header reports visible/total tasks. Empty sections stay labeled. Extra prerequisites remain numbered references; status and details use the complete task data.
        - In focus, Up/Down select displayed neighbors and update the neighborhood without moving the anchor; Left/Right browse all tasks, including hidden neighbors and unrelated tasks. **A** toggles focus/full map. Full maps retain spatial arrow navigation. A map that overflows says **pan to explore**, not **fit**.
        - In full maps, connected rounded bridges mark verified independent crossings. Extra wire-only rows make room for each bridge without splitting task boxes. Shared junctions, turns, ambiguous overlaps, and crossings without safe clearance stay unchanged. The legend counts rendered bridges. If route validation fails or exceeds its work limit, the original wires remain and the legend says line jumps are unavailable.
        - `-` and `+` select full-map mode and shorten or restore titles gradually (number and status always stay). **F** returns to automatic fit/focus. The selected box has a heavy border and accent text. Green means Done, red Blocked, cyan Working, and neutral Ready; written labels remain visible. Unsupported graphs and viewports too short for the anchored selected box fall back to the list.
    - **Teammates:** Shows working, idle, stopped, and needs-input counts; interrupted sessions count as needing input. Enter opens a live teammate, or quietly resumes a stopped teammate's saved session before opening it. Right opens details; Esc returns to the roster. Model, context, and directory appear above session IDs and paths. Root can open any teammate; teammate views can open their descendants.
        - Wider rosters also show Tasks (completed / currently assigned total) and the directory's final folder name. Reassigned tasks leave the previous owner's counts. Narrower views drop Directory first, then Tasks; full paths and counts remain in details.
        - Press `/` to filter names (case-insensitive). Enter applies the filter; Esc while editing clears it. Backspace edits the query. Press `/` again to edit an applied filter.
        - Shift+H hides or shows stopped teammates. Interrupted sessions remain visible for recovery. All teammates are visible by default; filters affect only this panel, not team state.
    - **Board:** Shows the latest 100 posts, one row each with sender, kind (post, reply, or outcome), summary, task, and time. The details pane shows recipients, task, summary, detail, and replies. Use `team_message history` to read older posts.
- N composes a task request for Main. C on a task sends feedback to its creator. Enter sends; Shift+Enter adds a newline; Esc cancels without losing the draft. These messages do not directly edit the task graph. Feedback resumes a stopped creator when possible; otherwise, the receipt explicitly reports delivery to Main instead.

A task request is a proposal, not an instruction to create a task. Main receives guidance to review the agreed scope and existing work first: reuse a task that already covers the request, extend one when coherent and permitted, or create distinct in-scope work. It should clarify unresolved scope conflicts and explain its decision with task references.

The send receipt confirms delivery, not acceptance or task creation. This is agent guidance, not an automatic semantic duplicate detector.

Each team tool call uses one line with a status dot, tool name, action, and result preview. Bold, colored badges such as `[todo]` separate statuses from titles and names.

The `+N lines` hint shows the hidden detail count. Ctrl+O expands the full response JSON; mouse-enabled Pi views also support clicking the row.

Tool summaries and team notification previews prefer teammate names over IDs. Message receipt IDs stay out of compact summaries. Ctrl+O expands the response, including IDs. Unknown teammates fall back to their IDs. UI state colors do not replace the underlying progress, ownership, or dependency fields.

## Main teammates share one team

A team has two kinds of teammate:

| | Main teammate | Sub teammate |
| --- | --- | --- |
| What it is | A top-level Pi session a person drives | An agent a teammate launched for delegated work |
| Terminal | Its own tab, pane, or window | None of its own; open it from the agent selector or the panel |
| Status shown in the terminal | Its own, combined with every sub teammate below it | Shown through its main teammate's tab |
| When idle | Keeps running | Stops after five minutes to free memory; a message or its parent resumes it |
| Parent | None | The teammate that launched it |
| Controls | Every sub teammate, and stops or resumes other main teammates | Only its own descendants, never a main teammate |

Any teammate asks the user a question with its own question tool. A sub teammate's open question marks its main teammate's tab as blocked.

- **Launch:** An agent starts a main teammate with `team_agent` (`action: "launch"`, `main: true`). The brief is its first prompt. It needs a name and may take a task, a model, a cwd, or a new worktree; access, extension, and analysis settings apply to sub teammates only. A teammate with enforced access cannot launch one. The new session opens in its own terminal:
    - **Herdr App (Herdr Core):** a new tab. In the same folder as its starter it is listed under the starter until the starter quits, then on its own; this applies when the starter is the session running the team coordinator (normally the one that created the team), and otherwise it is listed on its own. In another folder, such as a new worktree, it gets its own space.
    - **Herdr TUI:** a new tab in the workspace for its worktree.
    - **Otherwise:** its own tmux server; ac-teams prints the attach command.
- **Promote:** On the panel's Teammates tab, `P` stops a sub teammate and relaunches it as a main teammate. It keeps its session ID and history, its transcript moves to the normal Pi session folder so `/resume` lists it, and it stays in the team. It opens in its own terminal, as a launched main teammate does. A teammate with enforced access asks first, because the promoted session runs without the container.
- **Join:** `/teams join` lists project teams and adds this session to the chosen team as a main teammate. It posts open tasks, owners, and recent messages. `/teams join <team-id>` selects an exact team without a picker or a UI. Both forms refuse duplicate membership or a session whose current team has other teammates. Explicit IDs must match a team in the same project.
- **Leave:** `/teams leave` returns this session's in-progress tasks to `todo`, clears their ownership, and drops its main-teammate role; its record keeps its history. The last main teammate cannot leave while teammates are live.
- **Resume:** A session remembers its team in its transcript. Resuming it reconnects to the team; if no coordinator is running, ac-teams offers to run it here. Declining turns the team tools off for this session.

One main teammate runs the coordinator; the others connect to it. When that session exits, another main teammate takes over automatically and resumes the teammates that were working. See [operations](operations.md#coordinator-handover).

### Handoff through Herdr

When a main Pi session successfully reads `handoff/SKILL.md` through Pi's `read` tool, ac-teams appends instructions to that tool result. This is a Pi extension hook, not an injection into Claude Code or Codex.

The installation prefix does not matter; the skill file stays unchanged. The hook skips teammates, sessions with team tools disabled, failed reads, and other skill reads.

The sender decides whether the receiver belongs in the same team. It considers the user's intent and whether shared tasks, messages, and team control suit the handoff. For a standalone receiver, it follows the skill's normal launch instructions. For a same-team handoff, it launches the receiver as a main teammate with the handoff prompt as the brief, then follows the skill's acknowledgement steps.

If the launch fails, the sender reports it instead of handing off outside the team. A team-coordinator failure does not block an intentionally standalone handoff.

Reading the handoff skill opens the sender's team coordinator if needed, so there is a team to join. Task ownership does not transfer automatically; the extension adds no startup prompt or launcher.

This is agent guidance, not enforcement of arbitrary Herdr launches. Reads through shell commands do not trigger the hook.

## Show tasks and configure the displays

The task summary sits above the input editor; the agent selector sits below the editor. The task summary shows completed/total counts and up to five numbered task labels, ordered by:

1. In-progress work
2. Ready prerequisites blocking other tasks, with the most dependents first
3. Other ready work
4. Blocked work, marked `⊘` with prerequisite numbers such as `blocked by #3`
5. Recently completed work, newest first

The summary shows at most five tasks; `/teams` retains the full list. Completion time determines recent order for newly completed tasks. Older completed tasks without timestamps fall back to task-number order.

ac-teams leaves your existing footer intact and publishes a compact summary under the `ac-teams` extension-status key. Custom footers must support extension statuses to show it. In Zentui, use `/zentui extensions` to choose a placement for `ac-teams` if statuses are hidden by default. Agent navigation remains available in its own row even when the footer hides statuses.

Use `/teams config display` to toggle **Task summary** and **Agent selector** independently. Up/Down select a setting; Space or Enter toggles it; Esc closes. Changes save immediately for the current and future sessions. Other running sessions are not updated automatically. Both displays default to On.

Hiding a display does not stop agents, change tasks, or disable `/teams`. With the agent selector hidden, ordinary editor Down behavior returns. These global display preferences do not change the team's resource ceilings.

## Plan solo and team work

The tool guidance asks agents to use `team_task` for substantial work with three or more steps, explicit task lists, and coordinated deliverables, including solo research, design, implementation, and verification. Single trivial tasks and conversation need no list. This is guidance, not automatic task creation or enforcement.

Before creating tasks, identify which outputs each task needs. If useful initial work needs another task's verified output, record that prerequisite in `dependencies` (a start and completion gate). If grounded initial work can use an agreed interface or usable intermediate output, but acceptance needs another task done, use `completionDependencies` (a completion-only gate). State the available output and remaining acceptance requirement in the description. Send a task-linked message when an intermediate output becomes usable or changes. Keep coherent tasks intact; no need to split them into microtasks. Keep independent work parallel, and do not add edges just to fill the graph.

Create independent tasks in one call:

```json
{"action":"create","tasks":[{"title":"Review parser behavior","description":"Acceptance: identify malformed-input failures with reproduction steps."},{"title":"Review display ordering","description":"Acceptance: compare implementation and display tests, and report mismatches."}]}
```

A batch creates 1–100 tasks atomically: invalid input leaves no tasks created. Use either `tasks` or top-level task fields, not both. Existing single-task creation remains supported. A title is enough for a simple task; description defaults to title and label defaults to its first three words, capped at 60 characters. Supply explicit acceptance criteria for substantial or delegated work.

For dependent tasks, give prerequisites unique batch-only `key` names and reference them with `@key` in either `dependencies` or `completionDependencies`. References can point forward or backward within the batch, alongside existing task UUIDs. Keys start with a letter, contain only letters, digits, underscores, or hyphens, and have at most 64 characters. Missing keys, duplicate keys or edges (including across both fields), self-dependencies, and cycles (including mixed edges) reject the whole batch without changing stored tasks. Keys are not stored; responses and later calls use UUIDs.

For example, API and UI implementations may both need a shared contract; integration verification may need both implementations:

```text
Shared contract ──┬──> API ──┐
                  └──> UI ───┴──> Integration verification
```

Create this graph in one call:

```json
{"action":"create","tasks":[{"key":"contract","title":"Define shared contract"},{"key":"api","title":"Implement API","dependencies":["@contract"]},{"key":"ui","title":"Implement UI","dependencies":["@contract"]},{"title":"Verify integration","dependencies":["@api","@ui"]}]}
```

Before starting or delegating, check that recorded dependencies match the outputs each task needs. Creating tasks together does not make them independent. Integration verification can start only when both implementations are done; `blockedBy` automatically lists unfinished prerequisites. Write tests before implementation when useful; that alone is not a reason to block test-writing behind implementation. Reassess dependencies when scope changes, subject to task ownership and edit rules.

For work that can overlap, a consumer may instead use `completionDependencies:["@api","@ui"]`, provided its description identifies what it can do from an available contract or intermediate output. It may start and launch immediately, but cannot complete until both producers are done. `completionBlockedBy` lists unfinished prerequisites from both fields. `blockedBy` lists only unfinished start prerequisites. Neither field bypasses acceptance checks.

Start a task before working and complete it immediately when its own acceptance checks pass and every prerequisite is done. Separately assigned review gates parent integration, not implementation-task completion, unless the task's criteria require it. One agent normally works on one task at a time; teammates can work in parallel. Never complete partial work or work with unresolved failures.

Task list and mutation responses give the model compact summaries, including UUIDs, revisions, owners, both dependency fields, and both blocker lists. `read` returns full descriptions and acceptance criteria. Expanded tool responses retain full records for people to inspect.

## Give teammates bounded assignments

Prefer parallel execution for independent, meaningful work when it is likely to shorten completion time. Establish shared interfaces and launch independent work early rather than implementing it yourself first. The lead may orchestrate, implement, or combine both, whichever gets to a correct, maintainable, verified result fastest. Give each implementer a coherent outcome, including tests. Avoid duplicate work and unnecessary handoffs; do not split planning, implementation, and testing into mandatory separate roles. Keep small or tightly coupled tasks solo. Fresh scrutiny or context isolation can also justify delegation. Preserve project-required checks and independent review.

Before delegating a deliverable, create or reuse a shared task and pass it as the launch `task`. The new teammate owns it, you become its delegator, and its posts and completion outcome reach you. Track independently owned outcomes, not every agent, tool call, or procedural step. For example:

- A fix and an independently owned test assignment need separate tasks.
- A diagnosis others need for follow-up needs a task, even if the investigation is read-only.
- A quick lookup, clarification, or brief second opinion can skip a task unless its result needs coordination or follow-up.
- Running tests as part of a fix usually belongs to the fix's existing task.

Review the current task list and relevant details first. Reuse an existing task when it covers the assignment. If none does, create one with acceptance criteria. Example `team_task` arguments:

```json
{"action":"create","label":"Parser review","title":"Review parser errors and malformed input","description":"Read-only review of src/parser.ts. Acceptance: report concrete malformed-input failures with reproduction steps, or report that none were found."}
```

Pass the returned task UUID as `task`. Example `team_agent` arguments:

```json
{"action":"launch","name":"parser-review","task":"<task-id>","brief":"Review src/parser.ts for malformed-input failures. Read only; do not delegate or edit."}
```

The launch task must be a to-do task that is unowned or yours. Launch reserves it even when blocked; task start still checks `dependencies`. A failed launch returns its reservation. ac-teams neither creates tasks automatically nor blocks launches without tasks. After delegating, do distinct work or `wait`; do not repeat the delegated work.

Every launch needs a unique descriptive `name`: one or two lowercase words, hyphenated if two, at most 40 characters. For example, `parser-review` or `research`. `main`, `root`, and names matching an existing teammate's ID are reserved. Names remain stable across stop/resume; IDs remain the API references.

`cwd` defaults to the requesting teammate's directory. `model` (`provider/model`) and `thinking` default to that teammate's current selection. An explicit override wins. Native Pi selects the model; provider/account rejections remain visible in teammate status and notify the parent. There is no automatic model retry.

Launch returns a short record with the name, stable teammate ID, status, and cwd or worktree; `status` adds the PID and native session ID/path. If Pi exits or times out before it is ready, the error includes the end of its startup output. Interactive roots launch native Pi terminals in a team-private tmux server; headless roots keep the RPC transport. Finishing a turn makes the teammate idle only after Pi reports `agent_settled`. It does not stop the process.

Children load ac-teams explicitly and seed only the parent's actually loaded extension set. Configure presets by talking with Pi through `/teams config` (no file editing required), then optionally pass `extensions: {preset: "worker", include: ["<parent-extension-id>"], exclude: ["<optional-id>"]}` on launch. `full` can retain only that parent's set; nested delegation cannot widen it. Required safety/provider extensions cannot be excluded. Resume retains saved IDs and current installed versions, not a new preset. Skills, authentication storage, and cwd instructions still use native Pi behavior; any provider extension itself must be retained. Children receive their brief, not the parent's conversation. Load ac-teams only once in the root, either through Pi package settings or an explicit extension path.

Children can delegate through the same coordinator, subject to depth and capacity. You may delegate within the user's approved task unless the user restricts delegation. This does not expand filesystem, network, spending, or publishing permissions. Keep briefs bounded, and agree on file or section ownership and interfaces. Shared-file work needs targeted edits against current content; reread before editing and never blindly overwrite another writer's changes. Serialize overlapping edits or use separate worktrees when coordination cannot make them safe.

## Track progress separately from ownership

Start ready work directly; `start` claims an unowned task and begins it atomically. Use `claim` only to reserve work in advance. Complete work after checking acceptance criteria or report blockers. Starting requires every `dependencies` prerequisite done. Completion requires prerequisites from both fields done.

Each task has a stable team-local `number` and a 1–3-word `label` (at most 60 characters). Compact tool summaries and the editor task summary prefer `#3 Parser review`. The panel uses task titles: lists and full maps may shorten them, while focused graphs wrap them. Details retain the full title, description, and UUID.

Numbers follow creation order. Editing, filtering, or reopening tasks never changes their numbers. An omitted label is derived from the title's first three words, capped at 60 characters. An explicit label must satisfy the same limits.

Interim and final goals are ordinary tasks. Use dependencies for real prerequisites, not to make the diagram connected. Independent tasks remain disconnected until they genuinely contribute to a dependent task.

Progress and ownership remain separate:

- **Progress:** `status` is `todo`, `in_progress`, or `done`
- **Ownership:** `owner` is one teammate ID, or absent
- **Start prerequisites:** `dependencies` lists task IDs required before task start and completion. Derived `blockedBy` lists those not yet done.
- **Completion prerequisites:** `completionDependencies` lists additional task IDs required only before completion. Derived `completionBlockedBy` lists unfinished prerequisites from both fields. A task can be ready or working while its finish is blocked.

Full graphs use solid arrows for start prerequisites and dotted arrows labeled `finish` for completion-only prerequisites. Focused graphs label completion-only neighbors `For finish` or `Gates finish`. Details show both prerequisite lists and all completion blockers.

Use the returned task ID with these actions:

| Action | Effect |
| --- | --- |
| `claim` | Reserve an unowned to-do task, even if blocked. Progress stays `todo`. |
| `start` | Claim unowned work and move `todo` to `in_progress` atomically, only when every dependency is `done`. An existing owner must be the caller. |
| `complete` | The owner moves `in_progress` to `done`, after both prerequisite lists are done, with `acceptance: true` and an outcome `summary` (optional `detail`). One atomic step records the outcome post and the done state; an identical retry returns the original. Ownership remains. |
| `release` | Clear ownership. In-progress work returns to `todo`; done work stays `done`. |
| `reopen` | Explicitly move `done` to `todo`, retaining any owner and clearing the outcome reference; the outcome post stays. Refuse for active or done hard dependents, or done completion-only dependents. Active completion-only dependents may continue working. |

Starting never steals another owner's work. Only the owner can complete or release its work. An ancestor may explicitly release a stopped or interrupted descendant's ownership. The owner or root can reopen an owned task; any teammate can reopen an unowned one. Done tasks cannot be claimed until reopened.

Include `dependencies` and/or `completionDependencies` on creation or `edit`. Any teammate can edit unowned to-do metadata or add prerequisites. Only the owner can edit owned to-do or active work, including title, label, description, and either dependency field. Done tasks require explicit `reopen` before editing.

The coordinator rejects unknown IDs, self-references, duplicate edges within or across fields, and cycles across both edge kinds atomically. An optional `revision` rejects stale mutations.

Every effective dependency change returns a warning. Removing or replacing prerequisites on either to-do or active work requires the task owner to confirm the exact supplied edge lists with `confirmDependencyRemoval: true` and the current `revision`. Claim unowned work first.

This is the agent owner's confirmation, not routine human approval. Read the task, reassess the change, and submit its exact lists and revision; never blindly retry a stale request. Pure additions need no confirmation.

```json
{"action":"edit","id":"<task-id>","revision":4,"completionDependencies":["<remaining-prerequisite-id>"],"confirmDependencyRemoval":true}
```

Adding unfinished prerequisites to active work blocks completion without changing its progress or stopping its process. Continue only useful grounded work; pause when continuing is unsound. Completed results stay protected, and existing reopen guards remain in force.

Every effective edit posts a concise built-in diff to the task's normal recipients, owners of tasks depending on it through either edge kind, and edit subscribers. Recipients are deduplicated and exclude the editor.

Owners of newly added or removed prerequisites are not dependent-task owners merely because an edge changed. No broadcast or duplicate manual board post is needed. Unchanged metadata and reordered prerequisite sets produce no notice or revision increment.

`acceptance: true` asserts that the agent checked the acceptance criteria; it is not an independent test runner. Stop/crash retains ownership and progress. There is no automatic reassignment.

## Post to the board instead of polling

Post when the recipient needs a decision, question, blocker, or changed result. Task state already records ownership and start, and `team_task complete` publishes the outcome. Do not announce those again or acknowledge a notice.

Every post has a readable one-line `summary` that stands alone, optional `detail`, and an existing `task` or a `replyTo` post. Keep normal word spacing. Put required actions and critical caveats in the summary; keep supporting evidence in detail or a referenced artifact. Example `team_message` arguments:

```json
{"action":"send","task":"<task-id>","summary":"Parser rejects empty input with a clear error; two malformed cases still crash.","detail":"Repro: ..."}
```

Use exact teammate names (such as `"oom-review"`) or IDs in `recipients`; IDs remain valid. A post reaches its named `recipients`, the linked task's owner and delegator (the creator when there is none), the author of a replied-to post, and teammates waiting on that task, never the sender. A reply inherits its post's task. Posts are never broadcast: one with no recipients, task, or reply is rejected, as are unknown teammate IDs. Every teammate can read the full history.

Receipts and stored history retain resolved IDs. Every launch brief includes the delegator's exact recipient ID; use it rather than guessing `Main` or `lead`.

```json
{"action":"history","task":"<task-id>","limit":20}
{"action":"history","seq":42,"includeDetail":true}
```

History and search show summaries in model output by default, with `hasDetail` indicating supporting evidence. Use a notice's `seq` with `includeDetail: true` to retrieve that post's full detail, or `task` to narrow a discussion. Full records remain stored and available in the expanded tool display. These filters do not change routing or board access.

Without `after`, history and search return the newest matches (the oldest if the session running the team coordinator is older than 0.0.44). To read forward from the beginning, start with `after: 0`, then use the last returned `seq` as the next `after` cursor for the same filter. `search` adds a case-sensitive literal `query` over summaries and detail, even when detail is hidden in the result. Task, sequence, query, and cursor filters combine before pagination. Reads never consume posts. Task and message result pages are limited to 100 items.

Notices carry each post's summary and steer into the recipient's next safe point: an idle teammate wakes, a busy one sees them after its current tool batch. Read history only for detail your own work needs. A notice is acknowledged once it is persisted in the recipient's session, so a crash before that redelivers it. Receipts are scoped to the team and teammate, and failed acknowledgements remain retryable. Old receipts without that identity may be replayed once after upgrading rather than risk skipping another team's posts.

### Set notifications once, pause separately

Completion already notifies the task's delegator. For additional notifications, register a one-shot watch without pausing:

```json
{"action":"watch","tasks":["<task-id>"],"event":"completed"}
```

`completed` is the default. Progress posts do not consume it. Use `event: "message"` for the next task-linked post instead. Registration checks for missed events atomically; a completion watch on an already-completed task returns its outcome immediately. Repeating an active watch does not duplicate it. Each teammate can have up to 100 task/event watches.

Watches live in team state and survive unrelated messages, work, and coordinator restarts. `message` and `completed` trigger once per task/event; after triggering, they remain pending until the notification is persisted and acknowledged. A single post reaches each recipient once even when direct routing and multiple watches match.

Use `event: "edited"` to subscribe to every effective edit until explicitly cancelled:

```json
{"action":"watch","tasks":["<task-id>"],"event":"edited"}
```

Edit subscriptions persist across deliveries and acknowledgements. They share the 100 task/event limit, deduplicate repeated registration, and support missed-event catchup with `after`. An edit is also a task-linked post, so it can consume a next-message watch, but it never consumes a completion watch. `wait` rejects `event: "edited"`; register `watch` first, then `wait`.

```json
{"action":"unwatch","tasks":["<task-id>"]}
{"action":"wait"}
```

`unwatch` cancels the named tasks (omit `tasks` to cancel all; optionally specify `event`). `wait` pauses the agent without changing its watches. If unseen posts are already available, it returns them instead of pausing. Otherwise the turn ends without another model request; a new addressed post resumes it. There is no timeout or polling loop. The display says "Agent paused", not "Finished waiting".

For compatibility, `wait` with `tasks` also registers one-shot next-message watches for those tasks. Prefer explicit `watch` when the desired trigger is completion. No need to re-register after an unrelated message. Task starts and releases do not themselves send notifications. Effective edits send built-in change notices.

Messages survive crashes; exactly-once delivery or model execution does not. Avoid acknowledgement-only replies.

## Companion tools add guidance or terminal management

ac-teams works alone. ACStack adds planning, review, and shipping skills; Herdr adds terminal tabs, panes, and visible root sessions. These are companion capabilities, not automatic integrations. ac-teams does not open a Herdr pane for each teammate. Interactive teammates use a team-private tmux server and open in the current terminal when selected; headless roots use RPC teammates.

Other delegation tools can coexist. ac-teams warns when `Agent`, `SubagentWorkflow`, or `subagent` is active, but does not disable them. Its limits cover only teammates launched through `team_agent`. Use Pi's resource settings to disable other launchers if you want one team authority. Shell access and same-user extensions are not sandboxed unless a teammate is launched with [enforced access](access.md).

[Back to README](../README.md)
