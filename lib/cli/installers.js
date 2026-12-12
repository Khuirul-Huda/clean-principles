import fs from 'node:fs';
import path from 'node:path';
import rebasePaths from '../rebase-skill-paths.cjs';
import { writeFileIfAllowed } from './file-writer.js';
import { mergeManagedBlock } from './managed-block.js';
import { OUTCOME } from './outcomes.js';

const { rebaseSkillPaths } = rebasePaths;

// Where the CLI puts the skills in a user's project; installed rule files must point there.
const INSTALLED_SKILLS_DIRECTORY = '.agents/skills';
const RULES_SOURCE = path.join('rules', 'source', 'core-principles.md');
const CURSOR_RULE = path.join('.cursor', 'rules', 'clean-principles.mdc');
const SKILL_FILE_NAME = 'SKILL.md';

const OUTCOMES_THAT_WRITE = new Set([OUTCOME.CREATED, OUTCOME.MERGED, OUTCOME.UPDATED]);
const OUTCOME_SUMMARY_PRIORITY = [OUTCOME.SKIPPED, OUTCOME.UPDATED, OUTCOME.CREATED];
const OUTCOME_DISPLAY_ORDER = [OUTCOME.CREATED, OUTCOME.UPDATED, OUTCOME.UNCHANGED, OUTCOME.SKIPPED];

function readPackageText(packageRoot, relativePath) {
  return fs.readFileSync(path.join(packageRoot, relativePath), 'utf8');
}

function readTextIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export function installAgentsFile({ packageRoot, targetDirectory }) {
  const destination = path.join(targetDirectory, 'AGENTS.md');
  const rules = rebaseSkillPaths(readPackageText(packageRoot, RULES_SOURCE), INSTALLED_SKILLS_DIRECTORY);
  const merge = mergeManagedBlock(readTextIfExists(destination), rules);

  if (OUTCOMES_THAT_WRITE.has(merge.outcome)) {
    writeFileIfAllowed({ destination, content: merge.text, overwrite: true });
  }
  return { label: 'AGENTS.md', outcome: merge.outcome, detail: merge.note };
}

export function installCursorRule({ packageRoot, targetDirectory, overwrite }) {
  const content = rebaseSkillPaths(readPackageText(packageRoot, CURSOR_RULE), INSTALLED_SKILLS_DIRECTORY);
  const destination = path.join(targetDirectory, CURSOR_RULE);
  const outcome = writeFileIfAllowed({ destination, content, overwrite });

  const detail = outcome === OUTCOME.SKIPPED ? 'exists with different content (use --force to replace)' : undefined;
  return { label: '.cursor/rules/clean-principles.mdc', outcome, detail };
}

function listFilesRecursively(rootDirectory) {
  const found = [];
  const visit = (relativeDirectory) => {
    const entries = fs.readdirSync(path.join(rootDirectory, relativeDirectory), { withFileTypes: true });
    for (const entry of entries) {
      const relativePath = path.join(relativeDirectory, entry.name);
      if (entry.isDirectory()) visit(relativePath);
      else found.push(relativePath);
    }
  };
  visit('');
  return found.sort();
}

function countSkills(skillsRoot) {
  return fs.readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsRoot, entry.name, SKILL_FILE_NAME)))
    .length;
}

function tallyOutcomes(outcomes) {
  const counts = new Map();
  for (const outcome of outcomes) counts.set(outcome, (counts.get(outcome) ?? 0) + 1);
  return counts;
}

function summarizeOutcome(counts) {
  const dominant = OUTCOME_SUMMARY_PRIORITY.find((outcome) => counts.has(outcome));
  return dominant ?? OUTCOME.UNCHANGED;
}

function describeTally(counts) {
  const parts = OUTCOME_DISPLAY_ORDER.filter((outcome) => counts.has(outcome))
    .map((outcome) => `${counts.get(outcome)} ${outcome}`);
  const hint = counts.has(OUTCOME.SKIPPED) ? ' (differing files kept; use --force to replace them)' : '';
  return `${parts.join(', ')}${hint}`;
}

export function installSkills({ packageRoot, targetDirectory, overwrite }) {
  const sourceRoot = path.join(packageRoot, 'skills');
  const destinationRoot = path.join(targetDirectory, ...INSTALLED_SKILLS_DIRECTORY.split('/'));

  const outcomes = listFilesRecursively(sourceRoot).map((relativePath) => writeFileIfAllowed({
    destination: path.join(destinationRoot, relativePath),
    content: fs.readFileSync(path.join(sourceRoot, relativePath)),
    overwrite,
  }));

  const counts = tallyOutcomes(outcomes);
  const isMixedResult = counts.size > 1 || counts.has(OUTCOME.SKIPPED);
  return {
    label: `${INSTALLED_SKILLS_DIRECTORY}/ (${countSkills(sourceRoot)} skills)`,
    outcome: summarizeOutcome(counts),
    detail: isMixedResult ? describeTally(counts) : undefined,
  };
}
