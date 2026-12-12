// Shared fixtures: a throwaway directory and a way to run node scripts without inheriting host
// state. This is not a test. Node's runner executes every file under test/, and a module that
// only exports things passes trivially.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// The hooks recognise their host by these variables. An inherited value would make results depend
// on where the suite happens to run (for instance inside an agent session).
const HOST_VARIABLES = ['CLAUDE_PLUGIN_ROOT', 'COPILOT_PLUGIN_DATA', 'PLUGIN_DATA'];

export function hermeticEnvironment(overrides = {}) {
  const environment = { ...process.env };
  for (const name of HOST_VARIABLES) delete environment[name];
  return { ...environment, ...overrides };
}

export function writeFiles(directory, files) {
  for (const [relativePath, content] of Object.entries(files)) {
    const destination = path.join(directory, relativePath);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
  }
}

/** Creates a temporary directory holding `files` and removes it when the test `t` ends. */
export function createSandbox(t, files = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'clean-principles-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  writeFiles(directory, files);
  return directory;
}

/** Lists every file below `directory` as sorted, forward-slash relative paths. */
export function listFiles(directory) {
  const found = [];
  const visit = (relativeDirectory) => {
    const entries = fs.readdirSync(path.join(directory, relativeDirectory), { withFileTypes: true });
    for (const entry of entries) {
      const relativePath = path.join(relativeDirectory, entry.name);
      if (entry.isDirectory()) visit(relativePath);
      else found.push(relativePath.split(path.sep).join('/'));
    }
  };
  visit('');
  return found.sort();
}

/** Runs `node <script>` with the same Node that runs the suite, so the version matrix applies. */
export function runScript({ script, args = [], cwd, env = {}, input }) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd,
    env: hermeticEnvironment(env),
    input,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}
