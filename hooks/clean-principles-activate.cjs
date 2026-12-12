#!/usr/bin/env node
// clean-principles — SessionStart hook
// Injects the always-on ruleset into the session context, with skill paths made absolute so the
// agent can open them regardless of the working directory.

'use strict';

const fs = require('fs');
const path = require('path');
const { PLATFORM, detectPlatform } = require('./lib/platform.cjs');
const { rebaseSkillPaths } = require('../lib/rebase-skill-paths.cjs');

const RULES_RELATIVE_PATH = path.join('rules', 'source', 'core-principles.md');
const MISSING_FILE_CODES = new Set(['ENOENT', 'ENOTDIR']);

function readIfPresent(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    if (MISSING_FILE_CODES.has(error.code)) return null;
    // e.g. EACCES: a real problem the user should see, not a merely absent file.
    throw error;
  }
}

function candidatePluginRoots() {
  const roots = [process.env.CLAUDE_PLUGIN_ROOT, path.resolve(__dirname, '..')];
  return [...new Set(roots.filter(Boolean))];
}

function loadRules() {
  for (const pluginRoot of candidatePluginRoots()) {
    const text = readIfPresent(path.join(pluginRoot, RULES_RELATIVE_PATH));
    if (text !== null) return rebaseSkillPaths(text, path.join(pluginRoot, 'skills'));
  }
  return null;
}

function buildMissingRulesNotice() {
  const skillsDirectory = path.resolve(__dirname, '..', 'skills');
  return `Clean Principles: ${RULES_RELATIVE_PATH} was not found. Skills are under ${skillsDirectory}.`;
}

function emitInstructions(instructions) {
  const platform = detectPlatform();

  if (platform === PLATFORM.COPILOT) {
    process.stdout.write(JSON.stringify({ additionalContext: instructions }));
    return;
  }
  if (platform === PLATFORM.CODEX) {
    const output = { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: instructions } };
    process.stdout.write(JSON.stringify(output));
    return;
  }
  // Claude Code adds the raw stdout of a SessionStart hook to the session context.
  process.stdout.write(instructions);
}

if (require.main === module) emitInstructions(loadRules() ?? buildMissingRulesNotice());

module.exports = { loadRules };
