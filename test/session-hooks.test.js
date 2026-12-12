import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSandbox, runScript, writeFiles } from './support/sandbox.js';

const require = createRequire(import.meta.url);
const { CORE_REMINDER } = require('../hooks/lib/reminders.cjs');

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const ACTIVATE_HOOK = path.join(REPO_ROOT, 'hooks', 'clean-principles-activate.cjs');
const SUBAGENT_HOOK = path.join(REPO_ROOT, 'hooks', 'clean-principles-subagent.cjs');
const RULES_FILE = path.join('rules', 'source', 'core-principles.md');

// A skill path with no directory in front of it would dangle for an agent in another directory.
const BARE_SKILL_REFERENCE = /(?<![\w./\\-])skills\/[a-z0-9-]+\/SKILL\.md/;

const COPILOT = { COPILOT_PLUGIN_DATA: path.join(path.sep, 'tmp', 'copilot') };
const CODEX = { PLUGIN_DATA: path.join(path.sep, 'tmp', 'codex') };

const activate = (options = {}) => runScript({ script: ACTIVATE_HOOK, ...options });
const readRepoFile = (relativePath) => fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8');

describe('SessionStart hook', () => {
  it('prints the rules as plain text for Claude Code, with absolute skill paths', () => {
    const result = activate();

    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.startsWith('# Clean Principles'));
    assert.doesNotMatch(result.stdout, BARE_SKILL_REFERENCE);
    assert.ok(result.stdout.includes(path.join(REPO_ROOT, 'skills', 'clean-code', 'SKILL.md')));
  });

  it('wraps the same text for Codex', () => {
    const plain = activate().stdout;
    const output = JSON.parse(activate({ env: CODEX }).stdout);

    assert.deepEqual(output, { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: plain } });
  });

  it('wraps the same text for Copilot CLI', () => {
    const plain = activate().stdout;

    assert.deepEqual(JSON.parse(activate({ env: COPILOT }).stdout), { additionalContext: plain });
  });

  it('prefers the rules under CLAUDE_PLUGIN_ROOT', (t) => {
    const pluginRoot = createSandbox(t, { [RULES_FILE]: '# Custom\nRead skills/clean-code/SKILL.md\n' });

    const { stdout } = activate({ env: { CLAUDE_PLUGIN_ROOT: pluginRoot } });

    assert.equal(stdout, `# Custom\nRead ${path.join(pluginRoot, 'skills', 'clean-code', 'SKILL.md')}\n`);
  });

  it('falls back to the rules next to the hook when CLAUDE_PLUGIN_ROOT has none', (t) => {
    const emptyRoot = createSandbox(t);

    const { stdout } = activate({ env: { CLAUDE_PLUGIN_ROOT: emptyRoot } });

    assert.ok(stdout.startsWith('# Clean Principles'));
    assert.ok(stdout.includes(path.join(REPO_ROOT, 'skills')));
  });

  it('says so, briefly, when no rules file exists anywhere', (t) => {
    const lonelyPlugin = createSandbox(t, {
      'hooks/clean-principles-activate.cjs': readRepoFile('hooks/clean-principles-activate.cjs'),
      'hooks/lib/platform.cjs': readRepoFile('hooks/lib/platform.cjs'),
      'lib/rebase-skill-paths.cjs': readRepoFile('lib/rebase-skill-paths.cjs'),
    });

    const result = activate({ script: path.join(lonelyPlugin, 'hooks', 'clean-principles-activate.cjs') });

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /core-principles\.md was not found/);
  });

  it('fails loudly on an error other than "file not found"', (t) => {
    const pluginRoot = createSandbox(t);
    writeFiles(pluginRoot, { [path.join(RULES_FILE, 'inside.txt')]: 'the rules path is a directory' });

    const result = activate({ env: { CLAUDE_PLUGIN_ROOT: pluginRoot } });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /EISDIR/);
  });
});

describe('SubagentStart hook', () => {
  it('hands the subagent the reminder and the skills directory', () => {
    const result = runScript({ script: SUBAGENT_HOOK });

    assert.equal(result.status, 0, result.stderr);
    const { hookEventName, additionalContext } = JSON.parse(result.stdout).hookSpecificOutput;
    assert.equal(hookEventName, 'SubagentStart');
    assert.ok(additionalContext.includes(CORE_REMINDER));
    assert.ok(additionalContext.includes(`Skills directory: ${path.join(REPO_ROOT, 'skills')}.`));
  });

  it('uses CLAUDE_PLUGIN_ROOT when the host provides it', () => {
    const env = { CLAUDE_PLUGIN_ROOT: path.join(path.sep, 'opt', 'plugin') };
    const result = runScript({ script: SUBAGENT_HOOK, env });

    const { additionalContext } = JSON.parse(result.stdout).hookSpecificOutput;
    assert.ok(additionalContext.includes(path.join(path.sep, 'opt', 'plugin', 'skills')));
  });
});
