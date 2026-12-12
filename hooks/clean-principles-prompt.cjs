#!/usr/bin/env node
// clean-principles — UserPromptSubmit hook
// Adds a one-line reminder plus conditional, prompt-specific hints about which skill to read.
// The hints are suggestions: keyword routing is cheap but imprecise, so the model decides.

'use strict';

const path = require('path');
const { PLATFORM, detectPlatform } = require('./lib/platform.cjs');
const { matchSkillRoutes } = require('./lib/skill-routes.cjs');
const { CORE_REMINDER, WORKFLOW_REMINDER } = require('./lib/reminders.cjs');

const STDIN_TIMEOUT_MS = 1000;

function extractPrompt(rawInput) {
  const withoutByteOrderMark = rawInput.replace(/^﻿/, '');
  try {
    const payload = JSON.parse(withoutByteOrderMark);
    const hasPrompt = payload !== null && typeof payload.prompt === 'string';
    return hasPrompt ? payload.prompt.trim() : '';
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    // Some hosts pipe the bare prompt instead of a JSON envelope.
    return withoutByteOrderMark.trim();
  }
}

function describeRoute(route, skillsDirectory) {
  const skillFile = path.join(skillsDirectory, route.skill, 'SKILL.md');
  return `- ${route.skill}: ${route.hint} Read: ${skillFile}`;
}

function buildPromptContext({ prompt, pluginRoot }) {
  const skillsDirectory = path.join(pluginRoot, 'skills');
  const routes = matchSkillRoutes(prompt);
  const lines = [CORE_REMINDER];

  if (routes.length > 0) {
    lines.push('Possibly relevant skills (hints, not orders):');
    lines.push(...routes.map((route) => describeRoute(route, skillsDirectory)));
  } else {
    lines.push(`Skills directory: ${skillsDirectory}`);
  }

  lines.push(WORKFLOW_REMINDER);
  return lines.join('\n');
}

function emitContext(additionalContext) {
  const output = { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext } };
  process.stdout.write(JSON.stringify(output));
}

function handlePrompt(rawInput) {
  // Intentionally a no-op on Copilot CLI: this hook only speaks the Claude Code / Codex format.
  if (detectPlatform() === PLATFORM.COPILOT) return;

  const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT || path.resolve(__dirname, '..');
  emitContext(buildPromptContext({ prompt: extractPrompt(rawInput), pluginRoot }));
}

function readStandardInput(onComplete) {
  let received = '';
  let isComplete = false;
  const complete = () => {
    if (isComplete) return;
    isComplete = true;
    onComplete(received);
  };

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => { received += chunk; });
  process.stdin.on('end', complete);
  process.stdin.on('error', complete);

  // Some hosts never close stdin; don't hang the user's prompt waiting for it.
  setTimeout(() => {
    complete();
    process.stdin.destroy();
  }, STDIN_TIMEOUT_MS).unref();
}

if (require.main === module) readStandardInput(handlePrompt);

module.exports = { extractPrompt, buildPromptContext };
