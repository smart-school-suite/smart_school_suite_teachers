// Runs the plain helper tests with Node's own test runner: copies each helper
// (an ES module with no imports) from utils/ next to its test as .mjs.
//
//   npm test

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HELPERS = ["authInputs", "accountActivation", "courseFilter", "examMarks", "materials", "materialUploads", "notificationCache", "notificationPreferences", "preferredTimes", "profileEdit", "scheduleScope", "schoolBranches", "schoolRecords", "teacher", "teaching"];

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), "unit-tests-"));
try {
  for (const name of HELPERS) {
    copyFileSync(join(here, "..", "..", "utils", `${name}.js`), join(work, `${name}.mjs`));
    copyFileSync(join(here, `${name}.test.mjs`), join(work, `${name}.test.mjs`));
  }
  const run = spawnSync(process.execPath, ["--test", ...HELPERS.map((name) => join(work, `${name}.test.mjs`))], {
    stdio: "inherit",
  });
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
