import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACTION, PART, UsageError, parseArgs } from '../lib/cli/args.js';

describe('parseArgs', () => {
  it('installs every part into the current directory by default', () => {
    assert.deepEqual(parseArgs([]), {
      action: ACTION.INSTALL,
      targetDirectory: null,
      overwrite: false,
      parts: [PART.AGENTS, PART.CURSOR, PART.SKILLS],
    });
  });

  it('takes the target directory from the single positional argument', () => {
    assert.equal(parseArgs(['some/project']).targetDirectory, 'some/project');
  });

  it('treats -f and --force alike', () => {
    assert.equal(parseArgs(['-f']).overwrite, true);
    assert.equal(parseArgs(['--force']).overwrite, true);
  });

  it('keeps only the selected parts when part flags are given', () => {
    const { parts } = parseArgs(['--agents-only', '--skills-only']);
    assert.deepEqual([...parts].sort(), [PART.AGENTS, PART.SKILLS]);
  });

  it('reports --version', () => {
    assert.equal(parseArgs(['--version']).action, ACTION.VERSION);
    assert.equal(parseArgs(['-v']).action, ACTION.VERSION);
  });

  it('lets help win over everything else, including a typo', () => {
    assert.equal(parseArgs(['--bogus', '--help']).action, ACTION.HELP);
    assert.equal(parseArgs(['--version', '-h']).action, ACTION.HELP);
  });

  it('rejects an unknown option instead of silently installing everything', () => {
    assert.throws(
      () => parseArgs(['--skill-only']),
      (error) => error instanceof UsageError && error.message.includes('--skill-only'),
    );
  });

  it('rejects a second positional argument', () => {
    assert.throws(
      () => parseArgs(['one', 'two']),
      (error) => error instanceof UsageError && error.message.includes('two'),
    );
  });
});
