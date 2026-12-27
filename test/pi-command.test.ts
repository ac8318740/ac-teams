import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { piCommand } from "../src/members/pi-command.ts";

test("members start the running Pi, and PATH is used only when it cannot be identified", () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "at-pi-command-"))), pkg = join(root, "pkg"), node = process.execPath;
  const old = { exec: process.execPath, script: process.argv[1], dir: process.env.PI_PACKAGE_DIR, custom: process.env.AC_TEAMS_PI };
  const manifest = (name: string) => writeFileSync(join(pkg, "package.json"), JSON.stringify({ name, bin: { pi: "cli.js" } }));
  const command = (exec: string, script: string) => { process.execPath = exec; process.argv[1] = script; return piCommand(); };
  try {
    mkdirSync(pkg);
    for (const file of ["pi", "cli.js", "rpc-entry.js"]) writeFileSync(join(pkg, file), "");
    writeFileSync(join(root, "app.js"), ""); symlinkSync(join(pkg, "cli.js"), join(root, "pi-link"));
    manifest("@earendil-works/pi-coding-agent");
    process.env.PI_PACKAGE_DIR = pkg; delete process.env.AC_TEAMS_PI;
    assert.deepEqual(command(join(pkg, "pi"), "/$bunfs/root/cli.ts"), [join(pkg, "pi")], "standalone build");
    assert.deepEqual(command(node, join(root, "pi-link")), [node, join(pkg, "cli.js")], "npm install through its bin link");
    assert.deepEqual(command(node, join(pkg, "rpc-entry.js")), [node, join(pkg, "cli.js")], "RPC entry does not force RPC mode on members");
    assert.deepEqual(command(node, join(root, "app.js")), ["pi"], "another program embedding Pi");
    assert.deepEqual(command(node, join(root, "missing.js")), ["pi"], "removed install");
    manifest("another-app");
    assert.deepEqual(command(join(pkg, "pi"), "/$bunfs/root/cli.ts"), ["pi"], "another compiled program");
    process.env.AC_TEAMS_PI = "/custom/pi";
    assert.deepEqual(piCommand(), ["/custom/pi"]);
  } finally {
    process.execPath = old.exec; process.argv[1] = old.script;
    if (old.dir === undefined) delete process.env.PI_PACKAGE_DIR; else process.env.PI_PACKAGE_DIR = old.dir;
    if (old.custom === undefined) delete process.env.AC_TEAMS_PI; else process.env.AC_TEAMS_PI = old.custom;
    rmSync(root, { recursive: true, force: true });
  }
});
