#!/usr/bin/env node

/**
 * clean-principles CLI installer
 * Puts the always-on rules (AGENTS.md), the Cursor rule, and the skills into a project.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTION, UsageError, parseArgs } from '../lib/cli/args.js';
import { exitCodeFor, formatFooter, formatResult } from '../lib/cli/report.js';
import { runInstall } from '../lib/cli/run-install.js';

const EXIT_OK = 0;
const EXIT_USAGE = 2;
const PACKAGE_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

function readPackageVersion() {
  const manifest = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'));
  return manifest.version;
}

function buildHelpText(version) {
  return `
🧼 clean-principles v${version}
Senior-level software engineering standards for AI coding agents.

Usage:
  npx clean-principles [options] [target-directory]

Options:
  -f, --force        Replace the .cursor rule and skill files when they differ from this
                     version (AGENTS.md is merged, never replaced)
  --agents-only      Only install AGENTS.md (a managed block; your own content is kept)
  --cursor-only      Only install .cursor/rules/clean-principles.mdc
  --skills-only      Only install .agents/skills/
  -v, --version      Show version
  -h, --help         Show this help message

The rules point at .agents/skills/, so install the skills too (the default).
Which agent reads which file is up to the agent; see "Verification" in the README.
`;
}

function install(options, version) {
  const targetDirectory = path.resolve(process.cwd(), options.targetDirectory ?? '.');
  console.log(`\n🧼 clean-principles v${version}`);
  console.log(`Target: ${path.relative(process.cwd(), targetDirectory) || '.'}\n`);

  const results = runInstall({
    packageRoot: PACKAGE_ROOT,
    targetDirectory,
    overwrite: options.overwrite,
    parts: options.parts,
  });

  results.forEach((result) => console.log(formatResult(result)));
  console.log(`\n${formatFooter(results).join('\n')}\n`);
  return exitCodeFor(results);
}

function parseOptions(argv) {
  try {
    return { options: parseArgs(argv) };
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    return { usageMessage: error.message };
  }
}

function main(argv) {
  const { options, usageMessage } = parseOptions(argv);
  if (usageMessage) {
    console.error(`${usageMessage}\nRun with --help for usage.`);
    return EXIT_USAGE;
  }

  const version = readPackageVersion();
  if (options.action === ACTION.HELP) console.log(buildHelpText(version));
  else if (options.action === ACTION.VERSION) console.log(`v${version}`);
  else return install(options, version);
  return EXIT_OK;
}

process.exitCode = main(process.argv.slice(2));
