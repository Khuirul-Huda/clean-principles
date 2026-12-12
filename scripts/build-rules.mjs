#!/usr/bin/env node

/**
 * Generates every always-on rules file from the single source of truth
 * (rules/source/core-principles.md) so the copies can never drift apart.
 *
 *   npm run build   -> write the generated files
 *   npm run check   -> exit 1 if any generated file is out of date
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_RELATIVE_PATH = 'rules/source/core-principles.md';

const GENERATED_NOTICE = `<!-- GENERATED from ${SOURCE_RELATIVE_PATH} by "npm run build". Do not edit directly. -->`;

const ANTIGRAVITY_FRONTMATTER = '---\ntrigger: always_on\n---\n';

const CURSOR_FRONTMATTER = [
  '---',
  'description: Clean Principles — SOLID, Clean Code, DRY/KISS/YAGNI, Design Patterns, Architecture, Testing, Rigorous Engineering, Clarify Before Build.',
  'globs: *',
  'alwaysApply: true',
  '---',
  '',
].join('\n');

const GENERATED_TARGETS = [
  { relativePath: 'AGENTS.md', frontmatter: '' },
  { relativePath: 'CLAUDE.md', frontmatter: '' },
  { relativePath: 'rules/core-principles.md', frontmatter: ANTIGRAVITY_FRONTMATTER },
  { relativePath: '.cursor/rules/clean-principles.mdc', frontmatter: CURSOR_FRONTMATTER },
];

export function renderGeneratedFiles(sourceText) {
  const body = sourceText.trimEnd();
  return GENERATED_TARGETS.map(({ relativePath, frontmatter }) => ({
    relativePath,
    content: `${frontmatter}${frontmatter ? '\n' : ''}${GENERATED_NOTICE}\n\n${body}\n`,
  }));
}

export function readRulesSource(repositoryRoot = REPOSITORY_ROOT) {
  return fs.readFileSync(path.join(repositoryRoot, SOURCE_RELATIVE_PATH), 'utf8');
}

function readIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function findStaleFiles(generatedFiles) {
  return generatedFiles.filter(({ relativePath, content }) => {
    return readIfExists(path.join(REPOSITORY_ROOT, relativePath)) !== content;
  });
}

function writeFiles(generatedFiles) {
  for (const { relativePath, content } of generatedFiles) {
    const destination = path.join(REPOSITORY_ROOT, relativePath);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
  }
}

function runCheck(generatedFiles) {
  const staleFiles = findStaleFiles(generatedFiles);
  if (staleFiles.length === 0) {
    console.log('Generated rules are up to date.');
    return 0;
  }
  for (const { relativePath } of staleFiles) console.error(`Out of date: ${relativePath}`);
  console.error('Run "npm run build" to regenerate.');
  return 1;
}

function runBuild(generatedFiles) {
  writeFiles(generatedFiles);
  for (const { relativePath } of generatedFiles) console.log(`Generated ${relativePath}`);
  return 0;
}

function main() {
  const generatedFiles = renderGeneratedFiles(readRulesSource());
  const isCheckMode = process.argv.includes('--check');
  process.exitCode = isCheckMode ? runCheck(generatedFiles) : runBuild(generatedFiles);
}

const isEntryPoint = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntryPoint) main();
