import assert from "node:assert/strict";
import test from "node:test";
import type { ProgramStatus, Terminal } from "@earendil-works/pi-tui";
import { reportPaneStatus } from "../src/ui/program-status.ts";

test("the pane status counts sub teammates and falls back to Pi's own status", () => {
  const sent: ProgramStatus[] = [];
  const terminal = { programStatus: { app: "pi", state: "done" }, setProgramStatus(status: ProgramStatus) { sent.push(status); } } as unknown as Terminal;
  const piReports = terminal.setProgramStatus;
  const team = { busy: true, blocked: false };
  const status = reportPaneStatus(terminal, () => team);
  assert.equal(sent.at(-1)?.state, "working", "a finished main with a working sub teammate is working");
  terminal.setProgramStatus({ app: "pi", state: "idle" });
  assert.equal(sent.at(-1)?.state, "working", "Pi's later reports do not hide the sub teammate");
  team.blocked = true; status.write();
  assert.deepEqual([sent.at(-1)?.state, sent.at(-1)?.kind], ["blocked", "question"]);
  terminal.setProgramStatus({ app: "pi", state: "blocked", kind: "permission" });
  assert.equal(sent.at(-1)?.kind, "permission", "Pi's own block is reported as is");
  terminal.setProgramStatus({ app: "pi", state: "done" });
  team.busy = team.blocked = false; status.write();
  assert.deepEqual(sent.at(-1), { app: "pi", state: "done" });
  team.busy = true;
  terminal.setProgramStatus({ state: "clear" });
  assert.equal(sent.at(-1)?.state, "clear", "Pi can still clear its status on exit");
  terminal.setProgramStatus({ app: "pi", state: "error" });
  status.restore();
  assert.deepEqual(sent.at(-1), { app: "pi", state: "error" });
  assert.equal(terminal.setProgramStatus, piReports);
});
