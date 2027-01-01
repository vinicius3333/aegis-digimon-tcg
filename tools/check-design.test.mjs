import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { test } from "node:test";

const script = join(import.meta.dirname, "check-design.mjs");
const stylesheet = "apps/web/src/career/panel.css";

function runCheck({ context, files, hookInput }) {
  const root = mkdtempSync(join(tmpdir(), "aegis-design-test-"));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  const mode = hookInput ? ["--hook"] : [];
  return spawnSync(process.execPath, [script, "--root", root, ...mode], {
    encoding: "utf8",
    input: hookInput ? JSON.stringify({ cwd: root, tool_input: hookInput }) : "",
  });
}

const strips = {
  "an inset shadow": ".panel { border-radius: var(--hud-radius-small); box-shadow: inset 4px 0 var(--tone); }",
  "a side border": ".panel { border-radius: var(--ds-radius-md); border-left: 3px solid var(--ds-accent); }",
  "a pseudo-element":
    '.panel { border-radius: var(--hud-radius); }\n.panel::before { position: absolute; top: 0; bottom: 0; left: 0; width: 4px; content: ""; background: #fa0; }',
  "a selected state":
    '.panel { border-radius: var(--hud-radius); }\n.panel[aria-current="true"] { box-shadow: inset 4px 0 0 var(--tone); }',
};

for (const [name, css] of Object.entries(strips)) {
  test(`fails on a side strip drawn with ${name}`, (context) => {
    const result = runCheck({ context, files: { [stylesheet]: css } });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /career\/panel\.css:\d+ {2}side-tab/);
    assert.match(result.stderr, /apps\/web\/src\/design\/DESIGN\.md/);
  });
}

test("passes a rounded box with a full border and a raised edge", (context) => {
  const css =
    ".panel { border: 2px solid var(--hud-rim); border-radius: var(--hud-radius); box-shadow: inset 0 2px #fff, 0 3px var(--hud-side); }";
  const result = runCheck({ context, files: { [stylesheet]: css } });
  assert.equal(result.status, 0, result.stderr);
});

test("reports springy motion without failing", (context) => {
  const css = ".panel { transition: transform 200ms cubic-bezier(0.3, 1.7, 0.5, 1); }";
  const result = runCheck({ context, files: { [stylesheet]: css } });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /bounce-easing 1/);
});

for (const [agent, hookInput] of Object.entries({
  "Claude Code": { file_path: stylesheet },
  Codex: { command: `*** Begin Patch\n*** Update File: ${stylesheet}\n@@\n*** End Patch` },
})) {
  test(`tells ${agent} about a side strip right after the edit`, (context) => {
    const result = runCheck({ context, files: { [stylesheet]: strips["an inset shadow"] }, hookInput });
    assert.equal(result.status, 0, result.stderr);
    const { hookSpecificOutput } = JSON.parse(result.stdout);
    assert.equal(hookSpecificOutput.hookEventName, "PostToolUse");
    assert.match(hookSpecificOutput.additionalContext, /career\/panel\.css:1 {2}side-tab/);
  });
}

test("stays silent after an edit outside the web app", (context) => {
  const result = runCheck({
    context,
    files: { "docs/notes.css": strips["a side border"] },
    hookInput: { file_path: "docs/notes.css" },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "");
});
