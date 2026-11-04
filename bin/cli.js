#!/usr/bin/env node

/**
 * clean-principles CLI installer
 * Installs Senior Engineer principles, rules, and skills into any project.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PACKAGE_ROOT = path.resolve(__dirname, '..');

const packageJson = JSON.parse(
  fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8')
);

const args = process.argv.slice(2);

function showHelp() {
  console.log(`
🧼 clean-principles v${packageJson.version}
Senior-level software engineering standards for AI coding agents.

Usage:
  npx clean-principles [options] [target-directory]

Options:
  -f, --force        Overwrite existing files without prompting
  --agents-only      Only install AGENTS.md
  --cursor-only      Only install .cursor/rules/clean-principles.mdc
  --skills-only      Only install .agents/skills/
  -v, --version      Show version
  -h, --help         Show this help message

Supported AI Agents:
  Cursor, Claude Code, OpenAI Codex, Google Antigravity, GitHub Copilot, Windsurf, Aider
`);
}

if (args.includes('-h') || args.includes('--help')) {
  showHelp();
  process.exit(0);
}

if (args.includes('-v') || args.includes('--version')) {
  console.log(`v${packageJson.version}`);
  process.exit(0);
}

const isForce = args.includes('-f') || args.includes('--force');
const isAgentsOnly = args.includes('--agents-only');
const isCursorOnly = args.includes('--cursor-only');
const isSkillsOnly = args.includes('--skills-only');
const isSelective = isAgentsOnly || isCursorOnly || isSkillsOnly;

const targetArg = args.find((arg) => !arg.startsWith('-'));
const targetDir = targetArg ? path.resolve(process.cwd(), targetArg) : process.cwd();

function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function copyFileSafe(srcPath, destPath, force) {
  if (!fs.existsSync(srcPath)) {
    return { status: 'missing', path: destPath };
  }

  if (fs.existsSync(destPath) && !force) {
    return { status: 'skipped', path: destPath };
  }

  ensureDirectory(path.dirname(destPath));
  fs.copyFileSync(srcPath, destPath);
  return { status: 'installed', path: destPath };
}

function copyDirectorySafe(srcDir, destDir, force) {
  if (!fs.existsSync(srcDir)) {
    return { status: 'missing', count: 0 };
  }

  ensureDirectory(destDir);
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  let count = 0;

  for (const entry of entries) {
    const srcEntry = path.join(srcDir, entry.name);
    const destEntry = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      const subResult = copyDirectorySafe(srcEntry, destEntry, force);
      count += subResult.count;
      continue;
    }

    if (fs.existsSync(destEntry) && !force) {
      continue;
    }

    fs.copyFileSync(srcEntry, destEntry);
    count++;
  }

  return { status: 'installed', count };
}

console.log(`\n🧼 clean-principles v${packageJson.version}`);
console.log(`Target: ${path.relative(process.cwd(), targetDir) || '.'}\n`);

const results = [];

// 1. Install AGENTS.md
if (!isSelective || isAgentsOnly) {
  const agentsSrc = path.join(PACKAGE_ROOT, 'AGENTS.md');
  const agentsDest = path.join(targetDir, 'AGENTS.md');
  results.push({ name: 'AGENTS.md', ...copyFileSafe(agentsSrc, agentsDest, isForce) });
}

// 2. Install Cursor rule
if (!isSelective || isCursorOnly) {
  const cursorSrc = path.join(PACKAGE_ROOT, '.cursor', 'rules', 'clean-principles.mdc');
  const cursorDest = path.join(targetDir, '.cursor', 'rules', 'clean-principles.mdc');
  results.push({ name: '.cursor/rules/clean-principles.mdc', ...copyFileSafe(cursorSrc, cursorDest, isForce) });
}

// 3. Install Skills into .agents/skills/
if (!isSelective || isSkillsOnly) {
  const skillsSrc = path.join(PACKAGE_ROOT, 'skills');
  const skillsDest = path.join(targetDir, '.agents', 'skills');
  const skillsRes = copyDirectorySafe(skillsSrc, skillsDest, isForce);
  results.push({
    name: '.agents/skills/ (7 modular skills)',
    status: skillsRes.status,
    detail: `${skillsRes.count} files`
  });
}

// Summary
for (const res of results) {
  const symbol = res.status === 'installed' ? '✔' : res.status === 'skipped' ? '↷' : '✖';
  const label = res.status === 'skipped' ? 'already exists (use -f to overwrite)' : 'installed';
  const detail = res.detail ? ` [${res.detail}]` : '';
  console.log(`  ${symbol} ${res.name}: ${label}${detail}`);
}

console.log(`
✨ clean-principles is active!
AI coding agents will now apply Senior Engineer standards across your codebase.\n`);
