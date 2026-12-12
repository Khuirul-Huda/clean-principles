import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BLOCK_BEGIN, BLOCK_END, ManagedBlockError, mergeManagedBlock } from '../lib/cli/managed-block.js';
import { OUTCOME } from '../lib/cli/outcomes.js';

const RULES = '# Rules\n\nBe kind.';
const MANAGED_RULES = `${BLOCK_BEGIN}\n${RULES}\n${BLOCK_END}`;

// The heading of the whole-file copies earlier versions wrote, spelled out on purpose: it must
// keep matching real files even if the constant in the implementation is edited.
const UNMANAGED_COPY = '# Clean Principles — Active Coding Standards & Quality Gates\n\nold copy\n';

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

describe('mergeManagedBlock', () => {
  it('creates a file made of the managed block alone', () => {
    assert.deepEqual(mergeManagedBlock(null, RULES), {
      text: `${MANAGED_RULES}\n`,
      outcome: OUTCOME.CREATED,
    });
  });

  it('appends the block below existing user content and keeps that content', () => {
    const userText = '# Mine\n\nUse tabs.\n';
    const { text, outcome } = mergeManagedBlock(userText, RULES);

    assert.equal(outcome, OUTCOME.MERGED);
    assert.equal(text, `# Mine\n\nUse tabs.\n\n${MANAGED_RULES}\n`);
  });

  it('does not start a whitespace-only file with blank lines', () => {
    assert.equal(mergeManagedBlock('\n \n', RULES).text, `${MANAGED_RULES}\n`);
  });

  it('is a no-op when the same rules are merged again', () => {
    const first = mergeManagedBlock('# Mine\n', RULES);
    const second = mergeManagedBlock(first.text, RULES);

    assert.equal(second.outcome, OUTCOME.UNCHANGED);
    assert.equal(second.text, first.text);
  });

  it('replaces only the managed block when the rules changed', () => {
    const existing = `before\n\n${BLOCK_BEGIN}\nOLD RULES\n${BLOCK_END}\n\nafter\n`;
    const { text, outcome } = mergeManagedBlock(existing, RULES);

    assert.equal(outcome, OUTCOME.UPDATED);
    assert.equal(text, `before\n\n${MANAGED_RULES}\n\nafter\n`);
    assert.equal(countOccurrences(text, BLOCK_BEGIN), 1);
  });

  it('leaves a file that already holds an unmanaged copy untouched and says why', () => {
    const { text, outcome, note } = mergeManagedBlock(UNMANAGED_COPY, RULES);

    assert.equal(outcome, OUTCOME.SKIPPED);
    assert.equal(text, UNMANAGED_COPY);
    assert.match(note, /unmanaged copy/);
  });

  it('refuses to guess when the markers are unbalanced', () => {
    const missingEnd = `${BLOCK_BEGIN}\nhalf a block\n`;
    const endBeforeBegin = `${BLOCK_END}\n${BLOCK_BEGIN}\n`;

    for (const existing of [missingEnd, endBeforeBegin, BLOCK_END]) {
      assert.throws(() => mergeManagedBlock(existing, RULES), ManagedBlockError);
    }
  });
});
