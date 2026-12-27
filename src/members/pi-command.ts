import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";
import { getPackageDir } from "@earendil-works/pi-coding-agent";

/** Command words that start the same Pi as this process; `pi` on PATH can be another version. AC_TEAMS_PI overrides it. */
export function piCommand(): string[] {
  if (process.env.AC_TEAMS_PI) return [process.env.AC_TEAMS_PI];
  try {
    const root = realpathSync(getPackageDir());
    const inside = (file: string) => realpathSync(file).startsWith(root + sep);
    const { name, bin } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    if (name === "@earendil-works/pi-coding-agent") {
      // Standalone builds (including Pi-Bolt) are their own executable; npm installs run a script under Node.
      if (inside(process.execPath)) return [process.execPath];
      const script = join(root, bin.pi);
      if (inside(process.argv[1]) && existsSync(script)) return [process.execPath, script];
    }
  } catch { /* The running install was moved or removed. */ }
  return ["pi"]; // Also reached when another program embeds Pi.
}
