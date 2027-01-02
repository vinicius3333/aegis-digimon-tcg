import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

const REPOSITORY = resolve(import.meta.dirname, "..");
const SOURCE_FOLDER = "apps/web/src";
const CONTRACT = "apps/web/src/design/DESIGN.md";
const DETECTOR_CONFIG = ".impeccable/config.json";
const CHECKED_EXTENSIONS = new Set([".css", ".tsx"]);
const CORNER_RULES = new Set(["side-tab", "border-accent-on-rounded"]);
const FINDINGS_EXIT_CODE = 2;

function listFiles({ root, folder }) {
  if (!existsSync(join(root, folder))) {
    return [];
  }
  return readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"));
}

function isCheckedFile(file) {
  return file.startsWith(`${SOURCE_FOLDER}/`) && CHECKED_EXTENSIONS.has(extname(file));
}

function resolveRadiusTokens(text) {
  return text.replace(/radius["']?\s*:[^;,{}\n]*/gi, (declaration) => declaration.replace(/var\(--[\w-]+\)/g, "8px"));
}

function runDetector(folder) {
  const isWindows = process.platform === "win32";
  const launcher = join(REPOSITORY, ".agents/skills/impeccable/scripts/impeccable");
  const [command, leading] = isWindows ? [`"${launcher}.cmd"`, []] : ["sh", [launcher]];
  const result = spawnSync(command, [...leading, "detect", "--json", SOURCE_FOLDER], {
    cwd: folder,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    shell: isWindows,
  });
  if (result.status !== 0 && result.status !== FINDINGS_EXIT_CODE) {
    throw new Error(`The design detector could not run.\n${result.error?.message ?? result.stderr}`);
  }
  return JSON.parse(result.stdout);
}

function detectFindings({ root, files }) {
  if (files.length === 0) {
    return [];
  }
  const copy = realpathSync(mkdtempSync(join(tmpdir(), "aegis-design-")));
  try {
    for (const file of files) {
      mkdirSync(dirname(join(copy, file)), { recursive: true });
      writeFileSync(join(copy, file), resolveRadiusTokens(readFileSync(join(root, file), "utf8")));
    }
    for (const file of [DETECTOR_CONFIG, "apps/web/package.json"]) {
      if (existsSync(join(root, file))) {
        cpSync(join(root, file), join(copy, file));
      }
    }
    return runDetector(copy).map((finding) => ({
      ...finding,
      file: relative(copy, finding.file).split(sep).join("/"),
    }));
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

function isBlocking(finding) {
  return finding.severity !== "advisory";
}

function formatFinding({ antipattern, file, line, snippet, description }) {
  return `${file}:${line}  ${antipattern}\n    ${snippet}\n    ${description}`;
}

function summarizeNotes(findings) {
  const counts = Object.entries(Object.groupBy(findings, (finding) => finding.antipattern));
  return counts.map(([rule, group]) => `${rule} ${group.length}`).join(", ");
}

function checkProject(root) {
  const findings = detectFindings({ root, files: listFiles({ root, folder: SOURCE_FOLDER }).filter(isCheckedFile) });
  const problems = findings.filter(isBlocking).map(formatFinding);
  const notes = summarizeNotes(findings.filter((finding) => !isBlocking(finding)));
  if (notes) {
    console.log(`Design notes that do not block: ${notes}.`);
  }
  if (problems.length === 0) {
    console.log("Design check passed.");
    return;
  }
  console.error(`Design check failed: ${problems.length} problem(s).\n\n${problems.join("\n\n")}\n`);
  console.error(`Fix the code; do not add an exception to skip a fix. The rules are in ${CONTRACT}.`);
  process.exitCode = 1;
}

function readEditedFiles({ payload, root }) {
  const input = payload.tool_input ?? {};
  const patched = [...String(input.command ?? "").matchAll(/^\*\*\* (?:Add|Update) File: (.+)$/gm)];
  return [input.file_path, ...patched.map((match) => match[1].trim())]
    .filter(Boolean)
    .map((file) => resolve(payload.cwd ?? root, file))
    .filter((file) => existsSync(file))
    .map((file) => relative(root, realpathSync(file)).split(sep).join("/"))
    .filter(isCheckedFile);
}

function reportEdit(root) {
  const payload = JSON.parse(readFileSync(0, "utf8"));
  const findings = detectFindings({ root, files: readEditedFiles({ payload, root }) });
  const problems = findings.filter((finding) => CORNER_RULES.has(finding.antipattern)).map(formatFinding);
  if (problems.length === 0) {
    return;
  }
  const additionalContext = `This edit breaks a design rule that blocks the pull request. Fix it now.\n\n${problems.join("\n\n")}\n\nThe rules are in ${CONTRACT}.`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } }));
}

const { values } = parseArgs({ options: { hook: { type: "boolean" }, root: { type: "string", default: REPOSITORY } } });
const root = realpathSync(values.root);
const run = values.hook ? reportEdit : checkProject;
try {
  run(root);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
