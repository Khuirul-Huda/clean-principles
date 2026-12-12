import { PART } from './args.js';
import { installAgentsFile, installCursorRule, installSkills } from './installers.js';
import { ManagedBlockError } from './managed-block.js';
import { OUTCOME } from './outcomes.js';

const STEPS = [
  { part: PART.AGENTS, label: 'AGENTS.md', install: installAgentsFile },
  { part: PART.CURSOR, label: '.cursor/rules/clean-principles.mdc', install: installCursorRule },
  { part: PART.SKILLS, label: '.agents/skills/', install: installSkills },
];

// Node file-system errors carry codes such as ENOENT or EACCES; ERR_* codes mean a bug in this
// tool and must surface as a crash rather than be reported as a normal install failure.
const FILE_SYSTEM_ERROR_CODE = /^E[A-Z]+$/;

function isExpectedInstallError(error) {
  if (error instanceof ManagedBlockError) return true;
  return typeof error.code === 'string' && FILE_SYSTEM_ERROR_CODE.test(error.code);
}

function attempt({ label, install }, context) {
  try {
    return install(context);
  } catch (error) {
    if (!isExpectedInstallError(error)) throw error;
    return { label, outcome: OUTCOME.FAILED, detail: error.message };
  }
}

/** Runs the selected install steps; one failing step never hides the result of the others. */
export function runInstall(context) {
  return STEPS
    .filter((step) => context.parts.includes(step.part))
    .map((step) => attempt(step, context));
}
