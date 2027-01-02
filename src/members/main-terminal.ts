import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import { promisify } from "node:util";
import type { Member } from "../types.ts";

const exec = promisify(execFile);
/** Pi custom entry in a main teammate's transcript: which team it belongs to. Holds no secrets. */
export const teamEntryType = "ac-teams-team";
export interface TeamEntry { team: string; member: string; left?: boolean }
export const handoverPrompt = "Your process was restarted during a coordinator handover. Check your last steps and continue your current task.";

/** A main teammate's environment: no teammate identity, teammate role, or teammate Herdr opt-out. */
export function mainEnv(env: NodeJS.ProcessEnv = process.env): Record<string, string> {
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || key === "ACSTACK_AGENT_ROLE" || key.startsWith("AC_TEAMS_") || (key === "HERDR_ENV" && value === "0") || key === "TMUX" || key === "TMUX_PANE") continue;
    clean[key] = value;
  }
  return clean;
}

const sessionLabel = "ac-teams.session";
let labeling = Promise.resolve();
/** Marks this process's Herdr Core terminal with its session, so other mains can find its tab; no session clears the mark. */
export function labelTerminal(sessionId = ""): Promise<void> {
  const terminal = process.env.HC_TERMINAL_ID;
  if (!terminal) return Promise.resolve();
  // One at a time, so a clear on exit cannot finish before an earlier mark.
  return labeling = labeling.then(async () => {
    try { await exec("hc", ["label", terminal, `${sessionLabel}=${sessionId}`], { timeout: 5000 }); }
    catch { /* Only tab switching needs the label, and it reports a missing one. */ }
  });
}

async function visitCoreTerminal(sessionId: string | undefined): Promise<void> {
  let addresses: string[] = [];
  try {
    const { terminals } = JSON.parse((await exec("hc", ["ls", "--json", "--label", `${sessionLabel}=${sessionId}`], { timeout: 5000, maxBuffer: 4 * 1024 * 1024 })).stdout);
    addresses = terminals.map((terminal: { address: string }) => terminal.address);
  } catch { /* Reported below. */ }
  const [address] = addresses;
  if (!address) throw new Error("Could not find this main in Herdr. Open its tab manually.");
  // A main that crashed leaves its label on the old terminal.
  if (addresses.length > 1) throw new Error(`This main is in one of these terminals: ${addresses.join(", ")}. Ctrl-click one to open it.`);
  // Herdr App picks the visible tab: herdr-app reaches it on this machine, herdr-link on the user's desktop.
  for (const [command, ...args] of [["herdr-app", "do", "agent.focus", "--terminal", address], ["herdr-link", "focus", address]]) {
    try { await exec(command, args, { timeout: 15000 }); return; } catch { /* Missing, older, or not connected. */ }
  }
  throw new Error(`Could not switch tabs in Herdr App. This main is in terminal ${address}; Ctrl-click ${address} to open it.`);
}

export async function visitMain(member: Pick<Member, "sessionId" | "sessionFile">): Promise<void> {
  if (process.env.HERDR_ENV !== "1" && process.env.HC_TERMINAL_ID) return visitCoreTerminal(member.sessionId);
  if (process.env.HERDR_ENV !== "1") throw new Error("Open this main in its own terminal. Tab switching requires Herdr.");
  try {
    const result = JSON.parse((await exec("herdr", ["agent", "list"], { timeout: 5000, maxBuffer: 4 * 1024 * 1024 })).stdout);
    const agents = result.result?.agents;
    if (!Array.isArray(agents)) throw new Error("Missing agents");
    const matches = agents.filter(agent => agent?.agent === "pi" && typeof agent.pane_id === "string" && (
      (member.sessionFile && agent.agent_session?.kind === "path" && agent.agent_session.value === member.sessionFile) ||
      (member.sessionId && agent.agent_session?.kind === "id" && agent.agent_session.value === member.sessionId)
    ));
    if (matches.length !== 1) throw new Error("Main is unavailable or ambiguous");
    await exec("herdr", ["agent", "focus", matches[0].pane_id], { timeout: 5000, maxBuffer: 65536 });
  } catch { throw new Error("Could not find or switch to this main in Herdr. Open its tab manually."); }
}

export interface MainLaunch { id: string; name: string; cwd: string; command: string[]; env: Record<string, string>; socket: string; /** Show it under the starting session in Herdr App. */ nest?: boolean }
/**
 * Opens a main teammate where the user can switch to it: its own Herdr tab in the workspace for its worktree (Herdr TUI),
 * its own Herdr Core terminal (a tab in Herdr App), or else a tmux session on a socket of its own, so the coordinator owner's tmux kill-server cannot reach it. Returns a user notice.
 */
export async function launchMain(spec: MainLaunch): Promise<string> {
  if (spec.env.HERDR_ENV === "1") {
    const herdr = async (...args: string[]) => JSON.parse((await exec("herdr", args, { env: spec.env, timeout: 10000, maxBuffer: 4 * 1024 * 1024 })).stdout);
    const workspaces = (await herdr("workspace", "list")).result?.workspaces as { workspace_id: string; worktree?: { checkout_path?: string } }[] | undefined;
    const workspace = workspaces?.find(entry => entry.worktree?.checkout_path === spec.cwd);
    const created = workspace
      ? await herdr("tab", "create", "--workspace", workspace.workspace_id, "--cwd", spec.cwd, "--label", spec.name, "--focus")
      : await herdr("workspace", "create", "--cwd", spec.cwd, "--label", spec.name, "--focus");
    const pane = created.result?.root_pane?.pane_id;
    if (typeof pane !== "string") throw new Error("Herdr did not report the new tab's pane");
    // Herdr types the command into the pane's shell, so each word is quoted for it.
    await exec("herdr", ["pane", "run", pane, spec.command.map(word => `'${word.replaceAll("'", "'\\''")}'`).join(" ")], { env: spec.env, timeout: 10000 });
    return `${spec.name} opened in its own Herdr tab`;
  }
  const terminal = spec.env.HC_TERMINAL_ID;
  if (terminal) {
    const own = JSON.parse((await exec("hc", ["get", terminal, "--json"], { env: spec.env, timeout: 10000, maxBuffer: 4 * 1024 * 1024 })).stdout) as { cwd?: string; labels?: Record<string, string> };
    let here = false;
    try { here = realpathSync(own.cwd ?? "") === spec.cwd; } catch { /* The starter's folder is gone. */ }
    // Herdr App gives a terminal a tab only when it names a space; a main in another folder gets a space of its own.
    // shortcut: another folder always gets a new space, upgrade to reuse that folder's space when mains often share an existing worktree.
    const space = own.labels?.["herdr.space"] && (here ? own.labels["herdr.space"] : `sp${randomUUID().replaceAll("-", "")}`);
    // Herdr Core names are lower case, at most 32 characters, and unique among live terminals; teammate names are unique only in their team.
    const terminalName = `${spec.name.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 27)}-${randomUUID().slice(0, 4)}`;
    // It outlives its starter and never types notes into it; Herdr App lists it under the starter until the starter quits.
    await exec("hc", ["run", "--bg", "--outlive-parent", "--no-notify", ...(spec.nest && here ? [] : ["--no-parent"]), "--name", terminalName, "--cwd", spec.cwd, ...(space ? ["--label", `herdr.space=${space}`] : []), "--", ...spec.command], { env: spec.env, timeout: 10000 });
    return `${spec.name} opened in its own Herdr terminal`;
  }
  await exec("tmux", ["-S", spec.socket, "new-session", "-d", "-s", spec.id, "-c", spec.cwd, "--", ...spec.command], { env: spec.env, timeout: 10000 });
  return `${spec.name} runs in tmux; attach with: tmux -S ${spec.socket} attach -t ${spec.id}`;
}
