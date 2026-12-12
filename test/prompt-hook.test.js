import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { hermeticEnvironment, runScript } from './support/sandbox.js';

const require = createRequire(import.meta.url);
const { extractPrompt, buildPromptContext } = require('../hooks/clean-principles-prompt.cjs');
const { CORE_REMINDER } = require('../hooks/lib/reminders.cjs');

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const PROMPT_HOOK = path.join(REPO_ROOT, 'hooks', 'clean-principles-prompt.cjs');
const PLUGIN_ROOT = path.join(path.sep, 'opt', 'plugin');

// Prompts without a keyword used to get a dump of all skill paths (about 1.3 KB per prompt).
const MAX_UNROUTED_CONTEXT_CHARACTERS = 600;
// The hook waits one second for stdin; anything near this limit means it hangs instead.
const HANG_LIMIT_MS = 10_000;

const envelope = (prompt) => JSON.stringify({ prompt });
const parseContext = (stdout) => JSON.parse(stdout).hookSpecificOutput;

describe('extractPrompt', () => {
  it('reads the prompt from the JSON envelope and trims it', () => {
    assert.equal(extractPrompt(envelope('  hello  ')), 'hello');
  });

  it('accepts a bare prompt that is not JSON', () => {
    assert.equal(extractPrompt('make it simple\n'), 'make it simple');
  });

  it('ignores a byte-order mark', () => {
    assert.equal(extractPrompt(`﻿${envelope('hello')}`), 'hello');
  });

  it('returns an empty prompt for input without one', () => {
    assert.equal(extractPrompt(''), '');
    assert.equal(extractPrompt('{"session":"1"}'), '');
    assert.equal(extractPrompt('null'), '');
  });
});

describe('buildPromptContext', () => {
  it('stays short and lists no skill files when nothing matched', () => {
    const context = buildPromptContext({ prompt: 'rename the button label', pluginRoot: PLUGIN_ROOT });

    assert.ok(context.includes(CORE_REMINDER));
    assert.ok(context.includes(`Skills directory: ${path.join(PLUGIN_ROOT, 'skills')}`));
    assert.doesNotMatch(context, /SKILL\.md|Possibly relevant/);
    assert.ok(context.length < MAX_UNROUTED_CONTEXT_CHARACTERS, `${context.length} characters`);
  });

  it('points at the absolute path of the matched skill only', () => {
    const context = buildPromptContext({ prompt: 'debug the crash', pluginRoot: PLUGIN_ROOT });

    assert.match(context, /Possibly relevant skills \(hints, not orders\)/);
    assert.ok(context.includes(`Read: ${path.join(PLUGIN_ROOT, 'skills', 'rigorous-engineering', 'SKILL.md')}`));
    assert.doesNotMatch(context, /clean-code|solid-principles/);
  });
});

describe('prompt hook process', () => {
  it('answers a JSON envelope with UserPromptSubmit context', () => {
    const result = runScript({ script: PROMPT_HOOK, input: envelope('fix the flaky test') });

    assert.equal(result.status, 0, result.stderr);
    const { hookEventName, additionalContext } = parseContext(result.stdout);
    assert.equal(hookEventName, 'UserPromptSubmit');
    assert.ok(additionalContext.includes(CORE_REMINDER));
    assert.match(additionalContext, /rigorous-engineering/);
  });

  it('builds skill paths from CLAUDE_PLUGIN_ROOT when the host provides it', () => {
    const env = { CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT };
    const result = runScript({ script: PROMPT_HOOK, env, input: envelope('hello') });

    assert.ok(parseContext(result.stdout).additionalContext.includes(path.join(PLUGIN_ROOT, 'skills')));
  });

  it('stays silent on Copilot CLI, which does not speak this output format', () => {
    const env = { COPILOT_PLUGIN_DATA: path.join(path.sep, 'tmp', 'copilot') };
    const result = runScript({ script: PROMPT_HOOK, env, input: envelope('debug this') });

    assert.equal(result.status, 0);
    assert.equal(result.stdout, '');
  });

  it('still answers, with complete output, when the host never closes stdin', async () => {
    const child = spawn(process.execPath, [PROMPT_HOOK], {
      env: hermeticEnvironment(),
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: HANG_LIMIT_MS,
    });
    const chunks = [];
    child.stdout.on('data', (chunk) => chunks.push(chunk));

    const [exitCode, signal] = await once(child, 'close');

    assert.equal(signal, null, 'the hook had to be killed');
    assert.equal(exitCode, 0);
    assert.equal(parseContext(Buffer.concat(chunks).toString('utf8')).hookEventName, 'UserPromptSubmit');
  });
});
