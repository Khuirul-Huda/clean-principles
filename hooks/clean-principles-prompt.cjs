#!/usr/bin/env node
// clean-principles — UserPromptSubmit hook
// Inspects user prompt on every turn:
// 1. Detects domain (testing, architecture, SOLID, patterns, refactoring, clarify)
// 2. Instructs the agent to read the corresponding full SKILL.md file if relevant
// 3. If no trigger matched, gives the full path of skills directory in case LLM is unsure
// 4. Injects core Clean Principles constraints into agent context

const path = require('path');

const isCopilot = Boolean(process.env.COPILOT_PLUGIN_DATA);
const isCodex = !isCopilot && Boolean(process.env.PLUGIN_DATA);

const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT || path.resolve(__dirname, '..');
const skillsDir = path.join(pluginRoot, 'skills');

const SKILL_MAP = [
  {
    name: 'clarify-before-build',
    relPath: 'skills/clarify-before-build/SKILL.md',
    triggers: [/\b(simple|quick|basic|clean|proper|production[- ]ready)\b/i],
    instruction: 'Ambiguous scope detected. Halt unrequested assumptions and ask 1 targeted clarifying question before writing code. Read full skill:'
  },
  {
    name: 'rigorous-engineering',
    relPath: 'skills/rigorous-engineering/SKILL.md',
    triggers: [/\b(debug|debugging|bug|fix|error|issue|cache|caching|swr|defer|stale|auth|security|race|concurrency|review|audit|trade[- ]?off|workaround|shortcut|slop|broken|fail|why)\b/i],
    instruction: 'Debugging/Review/Risky boundary task detected. Reject band-aid shortcuts and sycophancy; audit root cause & failure modes. Read full skill:'
  },
  {
    name: 'testing-principles',
    relPath: 'skills/testing-principles/SKILL.md',
    triggers: [/\b(test|tests|testing|mock|stub|unit[- ]test|integration[- ]test|e2e|tdd|assert)\b/i],
    instruction: 'Testing task detected. Read full testing skill before writing tests:'
  },
  {
    name: 'solid-principles',
    relPath: 'skills/solid-principles/SKILL.md',
    triggers: [/\b(solid|class|classes|interface|interfaces|inheritance|polymorphism|coupling|cohesion|single responsibility)\b/i],
    instruction: 'Class/Interface/OOP task detected. Read full SOLID skill before implementing:'
  },
  {
    name: 'design-patterns',
    relPath: 'skills/design-patterns/SKILL.md',
    triggers: [/\b(pattern|patterns|factory|strategy|observer|repository|singleton|adapter|decorator|facade|builder)\b/i],
    instruction: 'Design pattern detected. Read full design patterns skill to verify problem fit:'
  },
  {
    name: 'architecture-principles',
    relPath: 'skills/architecture-principles/SKILL.md',
    triggers: [/\b(architect|architecture|system design|layer|layers|boundary|boundaries|hexagonal|clean architecture|microservice|module structure)\b/i],
    instruction: 'System architecture task detected. Read full architecture skill before structuring:'
  },
  {
    name: 'dry-kiss-yagni',
    relPath: 'skills/dry-kiss-yagni/SKILL.md',
    triggers: [/\b(dry|kiss|yagni|duplicate|duplication|over[- ]engineer|bloat|simplify|minimal|boilerplate)\b/i],
    instruction: 'DRY/KISS/YAGNI task detected. Read full skill before refactoring:'
  },
  {
    name: 'clean-code',
    relPath: 'skills/clean-code/SKILL.md',
    triggers: [/\b(clean[- ]code|refactor|refactoring|naming|readability|code quality|formatting|function size)\b/i],
    instruction: 'Clean code / refactoring detected. Read full clean-code skill:'
  }
];

let input = '';
let done = false;

function finish() {
  if (done) return;
  done = true;

  if (isCopilot) {
    process.exit(0);
  }

  let prompt = '';
  try {
    const data = JSON.parse(input.replace(/^\uFEFF/, ''));
    prompt = (data.prompt || '').trim();
  } catch (e) {
    prompt = input.trim();
  }

  // Detect matching domain skills
  const matchedSkills = [];
  for (const item of SKILL_MAP) {
    const isMatched = item.triggers.some(rx => rx.test(prompt));
    if (isMatched) {
      const fullPath = path.join(pluginRoot, item.relPath);
      matchedSkills.push(`${item.instruction} read_file(${fullPath})`);
    }
  }

  let reminder = 'CLEAN PRINCIPLES ACTIVE: Functions ≤ 3 params, SRP, no magic numbers, DRY/KISS/YAGNI, root-cause only (no shortcuts/sycophancy).';
  if (matchedSkills.length > 0) {
    reminder += '\n' + matchedSkills.join('\n');
  } else {
    reminder += `\nSkills Directory: ${skillsDir}`;
    reminder += '\nIf unsure which principle or pattern applies, inspect the skills directory or read the relevant skill before coding:';
    reminder += `\n- ${path.join(skillsDir, 'clarify-before-build/SKILL.md')} (ambiguous scope: "simple", "clean", "production-ready")`;
    reminder += `\n- ${path.join(skillsDir, 'rigorous-engineering/SKILL.md')} (debugging, caching/auth boundaries, anti-sycophancy, root-cause fixes)`;
    reminder += `\n- ${path.join(skillsDir, 'solid-principles/SKILL.md')} (OOP, classes, interfaces, decoupling)`;
    reminder += `\n- ${path.join(skillsDir, 'architecture-principles/SKILL.md')} (system structure, layers, boundaries)`;
    reminder += `\n- ${path.join(skillsDir, 'testing-principles/SKILL.md')} (TDD, FIRST, AAA, mocks, pyramid)`;
    reminder += `\n- ${path.join(skillsDir, 'design-patterns/SKILL.md')} (Factory, Strategy, Observer, Repository, etc.)`;
    reminder += `\n- ${path.join(skillsDir, 'dry-kiss-yagni/SKILL.md')} (pruning bloat, duplication, KISS, YAGNI)`;
    reminder += `\n- ${path.join(skillsDir, 'clean-code/SKILL.md')} (naming, small functions, readability)`;
  }
  reminder += '\nRead first, check edge cases/failure modes, verify with real checks after the last edit.';

  try {
    const output = {
      hookSpecificOutput: {
        hookEventName: 'UserPromptSubmit',
        additionalContext: reminder
      }
    };

    process.stdout.write(JSON.stringify(output));
  } catch (e) {
    // Silent fail
  }
}

process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('error', () => { finish(); process.exit(0); });
process.stdin.on('end', finish);
setTimeout(() => { finish(); process.exit(0); }, 1000).unref();
