#!/usr/bin/env node
// clean-principles — Claude Code / Codex SessionStart activation hook
// Emits the full Clean Principles enforcement ruleset into session context.

const fs = require('fs');
const path = require('path');

const isCopilot = Boolean(process.env.COPILOT_PLUGIN_DATA);
const isCodex = !isCopilot && Boolean(process.env.PLUGIN_DATA);

const candidates = [
  process.env.CLAUDE_PLUGIN_ROOT ? path.join(process.env.CLAUDE_PLUGIN_ROOT, 'AGENTS.md') : null,
  path.join(__dirname, '..', 'AGENTS.md'),
  path.join(__dirname, 'AGENTS.md')
].filter(Boolean);

let instructions = '';
for (const candidate of candidates) {
  try {
    if (fs.existsSync(candidate)) {
      instructions = fs.readFileSync(candidate, 'utf8');
      break;
    }
  } catch (e) {}
}

if (!instructions) {
  instructions = `
# Clean Principles — Active Coding Standards & Quality Gates
ACTIVE ON EVERY PROMPT:
1. Ambiguity Gate: If scope is vague ("simple", "quick", "clean", "production-ready"), ask 1 targeted clarifying question before writing code.
2. Functions: Maximum 3 parameters. Single responsibility. No flag parameters.
3. Code Quality: Intention-revealing names. No magic numbers. No commented-out code. Catch specific exceptions. Return empty collections instead of null.
4. Design: DRY (one source of truth), KISS (simple over clever), YAGNI (no unrequested abstractions), SOLID principles.
5. Rigor: Fix root causes (never band-aid shortcuts), push back on flawed premises with evidence, audit failure modes, verify after final edit.
`;
}

if (isCopilot) {
  process.stdout.write(JSON.stringify({ additionalContext: instructions }));
} else if (isCodex) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext: instructions
    }
  }));
} else {
  // Claude Code SessionStart accepts raw stdout context
  process.stdout.write(instructions);
}
