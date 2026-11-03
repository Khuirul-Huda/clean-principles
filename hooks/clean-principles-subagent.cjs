#!/usr/bin/env node
// clean-principles — SubagentStart hook
// Injects Clean Principles reminder and skills directory to all spawned subagents.

const path = require('path');
const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT || path.resolve(__dirname, '..');
const skillsDir = path.join(pluginRoot, 'skills');

const reminder = `CLEAN PRINCIPLES ACTIVE: Functions ≤ 3 params, SRP, no magic numbers, DRY/KISS/YAGNI. Skills directory: ${skillsDir}. If unsure which principle applies, inspect this directory or read the relevant SKILL.md before completing task.`;

process.stdout.write(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: "SubagentStart",
    additionalContext: reminder
  }
}));
