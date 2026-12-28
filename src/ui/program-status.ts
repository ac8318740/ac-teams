import type { ProgramStatus, Terminal } from "@earendil-works/pi-tui";

type TeamAttention = Readonly<{ busy: boolean; blocked: boolean }>;

/** What the pane reports to its terminal: a question first, then anyone working, then Pi's own status. */
export function paneStatus(own: ProgramStatus, team: TeamAttention): ProgramStatus {
  if (own.state === "blocked" || own.state === "clear") return own;
  if (team.blocked) return { app: own.app, state: "blocked", kind: "question", message: "A sub teammate needs input" };
  return team.busy && own.state !== "working" ? { app: own.app, state: "working" } : own;
}

/**
 * Sends Pi's program status (OSC 7501) through paneStatus, so the pane counts its sub teammates.
 * Call `write` when the team's attention changes and `restore` to hand the status back to Pi.
 */
export function reportPaneStatus(terminal: Terminal, team: () => TeamAttention) {
  const report = terminal.setProgramStatus;
  // Pi repeats a status only when it changes, so start from the one it last sent.
  let own = (terminal as { programStatus?: ProgramStatus }).programStatus ?? { state: "idle" };
  const write = () => report.call(terminal, paneStatus(own, team()));
  terminal.setProgramStatus = status => { own = status; write(); };
  write();
  return { write, restore() { terminal.setProgramStatus = report; report.call(terminal, own); } };
}
