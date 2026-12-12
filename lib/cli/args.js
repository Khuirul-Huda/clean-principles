export class UsageError extends Error {}

export const ACTION = Object.freeze({ INSTALL: 'install', HELP: 'help', VERSION: 'version' });
export const PART = Object.freeze({ AGENTS: 'agents', CURSOR: 'cursor', SKILLS: 'skills' });

const ALL_PARTS = Object.values(PART);
const HELP_FLAGS = new Set(['-h', '--help']);
const VERSION_FLAGS = new Set(['-v', '--version']);
const FORCE_FLAGS = new Set(['-f', '--force']);
const PART_FLAGS = new Map([
  ['--agents-only', PART.AGENTS],
  ['--cursor-only', PART.CURSOR],
  ['--skills-only', PART.SKILLS],
]);

function isFlag(argument) {
  return argument.startsWith('-');
}

// An unknown option is an error, not something to ignore: silently dropping a typo such as
// "--skill-only" would install everything the user meant to skip.
export function parseArgs(argv) {
  if (argv.some((argument) => HELP_FLAGS.has(argument))) return { action: ACTION.HELP };
  if (argv.some((argument) => VERSION_FLAGS.has(argument))) return { action: ACTION.VERSION };

  const selectedParts = new Set();
  const positionals = [];
  let overwrite = false;

  for (const argument of argv) {
    if (FORCE_FLAGS.has(argument)) overwrite = true;
    else if (PART_FLAGS.has(argument)) selectedParts.add(PART_FLAGS.get(argument));
    else if (isFlag(argument)) throw new UsageError(`Unknown option: ${argument}`);
    else positionals.push(argument);
  }

  if (positionals.length > 1) {
    throw new UsageError(`Unexpected extra argument: ${positionals[1]}`);
  }

  return {
    action: ACTION.INSTALL,
    targetDirectory: positionals[0] ?? null,
    overwrite,
    parts: selectedParts.size > 0 ? [...selectedParts] : ALL_PARTS,
  };
}
