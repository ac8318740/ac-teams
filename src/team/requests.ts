import { Type } from "typebox";
import { Value } from "typebox/value";
import { taskLabelMaxLength, taskLabelPattern, memberNameMaxLength, memberNamePattern, batchTaskKeyMaxLength, batchTaskKeyPattern } from "../types.ts";

const id = Type.String({ minLength: 1, maxLength: 128 });
const text = Type.String({ minLength: 1, maxLength: 16000 });
export const AgentSchema = Type.Object({
  action: Type.Union(["launch", "list", "status", "stop", "resume", "limits", "cleanup"].map(v => Type.Literal(v))),
  name: Type.Optional(Type.String({ minLength: 1, maxLength: memberNameMaxLength, pattern: memberNamePattern.source, description: "Required on launch: a unique descriptive one- or two-word lowercase name, e.g. parser or code-review. Retained on resume." })),
  id: Type.Optional(Type.String({ minLength: 1, maxLength: 128, description: "Teammate ID for status, stop, resume, and cleanup." })), brief: Type.Optional(text), cwd: Type.Optional(Type.String({ minLength: 1, maxLength: 4096 })),
  model: Type.Optional(Type.String({ minLength: 1, maxLength: 256, description: "Launch/resume: provider/model, such as anthropic/claude-opus-4-5. Omit to use your own model." })),
  thinking: Type.Optional(Type.Union(["off", "minimal", "low", "medium", "high", "xhigh"].map(v => Type.Literal(v)))),
  analysis: Type.Optional(Type.Union([Type.Literal("auto"), Type.Literal("separate")], { description: "Launch/resume only: auto (default) requests existing pi-lens same-workspace reuse, possibly outside this team; explicit environment opt-outs win. Choose separate for different environments or rules, uncertain compatibility, or independent analyzer state. Does not disable checks or guarantee attachment. Resume keeps the saved preference unless overridden; restricted teammates always use separate analysis." })),
  extensions: Type.Optional(Type.Object({
    preset: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    include: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 4096 }), { maxItems: 512, uniqueItems: true })),
    exclude: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 4096 }), { maxItems: 512, uniqueItems: true })),
  }, { additionalProperties: false, description: "Launch only: choose a user-configured extension preset and optional ID additions/removals before imports. Required safety/auth and coordination cannot be excluded. Omit to use the configured default, or the actual parent-loaded set if unconfigured. Full and include cannot exceed that parent set. Resume keeps saved IDs and loads current installed versions. See /teams config for IDs and configuration; do not invent a preset or silently fall back to full." })),
  main: Type.Optional(Type.Boolean({ description: "Launch only: true starts a main teammate in its own terminal tab. It keeps running when idle and the user can work in it directly. Omit for a sub teammate, which has no tab, reports its status through you, and stops when idle." })),
  worktree: Type.Optional(Type.Boolean()), base: Type.Optional(id), target: Type.Optional(Type.String({ minLength: 1, maxLength: 128, description: "Launch with worktree only: the branch this worktree's work should merge into. Not a teammate ID." })),
  stopped: Type.Optional(Type.Boolean({ description: "List only: true returns only stopped teammates, newest first. By default list returns the others and a stopped count." })),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  depth: Type.Optional(Type.Integer({ minimum: 0, maximum: 10 })),
  task: Type.Optional(Type.String({ minLength: 1, maxLength: 128, description: "Launch only: an existing to-do task the new teammate owns, with you as its delegator. Its activity reaches you; include its goal in the brief." })),
  access: Type.Optional(Type.Object({
    read: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 4096 }), { maxItems: 32 })),
    write: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 4096 }), { maxItems: 32 })),
    network: Type.Optional(Type.Object({
      allow: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 260 }), { maxItems: 64, description: "Hosts the teammate may reach through its proxy: host or *.host (subdomains), optionally :port; without a port, 80 and 443. [] allows only the model provider. Omit allow for any public destination." })),
    }, { additionalProperties: false, description: "Omit to keep the requester's network access. Children can only narrow it. The model provider stays reachable." })),
  }, { additionalProperties: false, description: "Launch only: OS-enforced directory access (Docker container). Paths are absolute or cwd-relative directories; write implies read and permits changing those live files; everything else on the host is hidden, and outbound access goes through a proxy that reaches only public addresses. Omit to inherit the requesting teammate's access; an unsandboxed requester then launches an unsandboxed teammate. Children can only narrow access. Launch fails if enforcement is unavailable; check team_agent list/limits sandbox first." })),
}, { additionalProperties: false });
const taskFields = {
  title: Type.Optional(Type.String({ minLength: 1, maxLength: 500 })),
  label: Type.Optional(Type.String({ minLength: 1, maxLength: taskLabelMaxLength, pattern: taskLabelPattern.source, description: "Optional 1–3-word label. Derived from title when omitted." })),
  description: Type.Optional(Type.String({ maxLength: 16000, description: "Details and acceptance criteria. Defaults to title; include explicit criteria for substantial or delegated work." })),
  dependencies: Type.Optional(Type.Array(id, { maxItems: 100, uniqueItems: true, description: "Prerequisite task UUIDs whose verified outputs this task needs before it can start; all must be done. In a create batch, use @key to reference another entry's key, including later entries. Use only when grounded initial work needs the verified output; these also gate completion. Owners can edit active edges: changes warn, new unfinished prerequisites block completion. Continue only useful grounded work; pause when continuing is unsound. Leave independent work unlinked. blockedBy is derived automatically." })),
  completionDependencies: Type.Optional(Type.Array(id, { maxItems: 100, uniqueItems: true, description: "Prerequisite task UUIDs required for acceptance, but not for useful grounded initial work. Gate completion only; start and launch remain allowed. In a create batch, @key also works here. Do not repeat dependencies. completionBlockedBy includes unfinished prerequisites from both fields." })),
};
export const TaskSchema = Type.Object({
  revision: Type.Optional(Type.Integer({ minimum: 1, description: "Expected current revision for stale-write safety. Required with confirmDependencyRemoval for removals/replacements." })), acceptance: Type.Optional(Type.Boolean()),
  confirmDependencyRemoval: Type.Optional(Type.Boolean({ description: "Edit only: TASK OWNER confirms the exact supplied dependency lists and removals/replacements at revision. Agent confirmation, not routine human approval. Required for both todo and active removals; claim unowned work first. Pure additions only warn. Read and reassess before confirming; never blindly retry stale requests." })),
  offset: Type.Optional(Type.Integer({ minimum: 0 })), limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  action: Type.Union(["create", "list", "read", "edit", "claim", "start", "release", "complete", "reopen"].map(v => Type.Literal(v))),
  id: Type.Optional(id), ...taskFields,
  summary: Type.Optional(Type.String({ minLength: 1, maxLength: 16000, description: "Complete: brief outcome, required action, and critical caveats, published atomically with done and delivered in notices. Put supporting evidence, file references, and check-by-check results in detail." })),
  detail: Type.Optional(Type.String({ minLength: 1, maxLength: 16000, description: "Complete: optional supporting evidence, checks run, file references, and fuller limitations, read on demand." })),
  tasks: Type.Optional(Type.Array(Type.Object({ ...taskFields,
    key: Type.Optional(Type.String({ minLength: 1, maxLength: batchTaskKeyMaxLength, pattern: batchTaskKeyPattern.source, description: "Unique batch-only name, e.g. worker. Other entries reference it with dependencies or completionDependencies: ['@worker']. Not stored; use returned UUIDs after creation." })),
    title: Type.String({ minLength: 1, maxLength: 500 }),
  }, { additionalProperties: false }), { minItems: 1, maxItems: 100, description: "Create several tasks atomically. Use instead of top-level task fields. Both dependency fields accept existing UUIDs and @key references to entries in this batch. Missing keys, duplicate edges (also across fields), self-dependencies, and cycles (also mixed edges) reject the whole batch." })),
}, { additionalProperties: false });
export const MessageSchema = Type.Object({
  action: Type.Union(["send", "history", "search", "wait", "watch", "unwatch"].map(v => Type.Literal(v))),
  event: Type.Optional(Type.Union([Type.Literal("message"), Type.Literal("completed"), Type.Literal("edited")], { description: "Watch: completed (default) and message are one-shot; edited subscribes persistently to every effective task edit until unwatch. Unwatch: optionally cancel only this event. Wait rejects edited; use watch then wait." })),
  seq: Type.Optional(Type.Integer({ minimum: 1, description: "History/search: retrieve only this post's sequence number, shown in notices." })),
  includeDetail: Type.Optional(Type.Boolean({ description: "History/search: include full supporting detail in model output (default false). Prefer seq or task to avoid fetching unrelated evidence." })),
  tasks: Type.Optional(Type.Array(id, { maxItems: 100, uniqueItems: true, description: "Watch: register task notifications without pausing; edited persists, message/completed are one-shot. Unwatch: cancel these tasks (omit to cancel all). Wait: optionally watch their next messages before pausing; existing watches survive." })),
  recipients: Type.Optional(Type.Array(id, { minItems: 1, maxItems: 100, uniqueItems: true, description: "Exact teammate names or IDs." })),
  summary: Type.Optional(Type.String({ minLength: 1, maxLength: 16000, description: "Send: brief outcome, question, or update, with any required action and critical caveats, delivered directly to recipients. Put supporting evidence, file references, and check-by-check results in detail." })),
  detail: Type.Optional(Type.String({ minLength: 1, maxLength: 16000, description: "Send: optional supporting evidence, checks run, file references, and fuller limitations, read only when needed." })),
  task: Type.Optional(Type.String({ minLength: 1, maxLength: 128, description: "Send: link an existing task; its owner and delegator receive the post. History/search: filter to this task." })),
  replyTo: Type.Optional(Type.String({ minLength: 1, maxLength: 128, description: "Send: the number (shown as [N] in notices) or ID of the post this answers; its author receives the reply and it stays on that post's task." })),
  query: Type.Optional(Type.String({ minLength: 1, maxLength: 500 })),
  after: Type.Optional(Type.Integer({ minimum: 0, description: "History/search: return the first matches after this sequence number, oldest first; 0 starts at the beginning. Omit for the newest matches." })), limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
}, { additionalProperties: false });
const UserActionSchema = Type.Object({
  action: Type.Union([Type.Literal("task_request"), Type.Literal("feedback"), Type.Literal("resume"), Type.Literal("promote"), Type.Literal("leave")]),
  id: Type.Optional(id), text: Type.Optional(text), confirmed: Type.Optional(Type.Boolean()),
  model: Type.Optional(Type.String({ minLength: 1, maxLength: 256 })),
  thinking: AgentSchema.properties.thinking,
}, { additionalProperties: false });
const ContextUsageSchema = Type.Object({
  tokens: Type.Union([Type.Null(), Type.Integer({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER })]),
  contextWindow: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
  percent: Type.Union([Type.Null(), Type.Number({ minimum: 0 })]),
}, { additionalProperties: false });
const EventSchema = Type.Union([Type.Object({
  type: Type.Literal("blocked"), active: Type.Boolean(),
}, { additionalProperties: false }), Type.Object({
  type: Type.Union(["agent_start", "agent_settled", "activity", "summary", "model_error", "cancelled", "telemetry"].map(v => Type.Literal(v))),
  text: Type.Optional(Type.String({ maxLength: 2000 })),
  model: Type.Optional(Type.String({ maxLength: 256 })),
  modelName: Type.Optional(Type.String({ maxLength: 256 })),
  contextUsage: Type.Optional(Type.Union([Type.Null(), ContextUsageSchema])),
}, { additionalProperties: false })]);
export function validate(operation: string, value: unknown): void {
  const schema = operation === "agent" ? AgentSchema : operation === "task" ? TaskSchema : operation === "message" ? MessageSchema : operation === "ui" ? UserActionSchema : operation === "event" ? EventSchema : undefined;
  if (!schema || !Value.Check(schema, value)) throw new Error(`Invalid ${operation} request`);
  if (operation === "agent") {
    const args = value as { action: string; name?: string };
    if (args.action === "launch" && !args.name) throw new Error("A descriptive teammate name is required on launch");
    if (args.action !== "launch" && args.name !== undefined) throw new Error("A teammate name can only be set on launch");
    if (args.action !== "launch" && args.action !== "resume" && (value as { analysis?: unknown }).analysis !== undefined) throw new Error("Analysis can only be set on launch or resume");
    if (args.action !== "launch" && (value as { extensions?: unknown }).extensions !== undefined) throw new Error("Extensions can only be selected on launch; resume keeps saved IDs");
    if (args.action !== "launch" && (value as { task?: unknown }).task !== undefined) throw new Error("A task can only be assigned on launch");
    if (args.action !== "launch" && (value as { access?: unknown }).access !== undefined) throw new Error("Access can only be set on launch; resume keeps the teammate's access");
  }
}
