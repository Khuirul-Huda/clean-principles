import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { writeFileIfAllowed } from '../lib/cli/file-writer.js';
import { OUTCOME } from '../lib/cli/outcomes.js';
import { createSandbox } from './support/sandbox.js';

const LONG_AGO = new Date('2001-01-01T00:00:00Z');

describe('writeFileIfAllowed', () => {
  it('creates the file together with its missing parent directories', (t) => {
    const destination = path.join(createSandbox(t), 'a', 'b', 'rule.md');

    assert.equal(writeFileIfAllowed({ destination, content: 'new', overwrite: false }), OUTCOME.CREATED);
    assert.equal(fs.readFileSync(destination, 'utf8'), 'new');
  });

  it('does not touch a file that already has identical content', (t) => {
    const destination = path.join(createSandbox(t, { 'rule.md': 'same' }), 'rule.md');
    fs.utimesSync(destination, LONG_AGO, LONG_AGO);

    assert.equal(writeFileIfAllowed({ destination, content: 'same', overwrite: true }), OUTCOME.UNCHANGED);
    assert.equal(fs.statSync(destination).mtime.getTime(), LONG_AGO.getTime());
  });

  it('keeps a file with different content unless overwriting was asked for', (t) => {
    const destination = path.join(createSandbox(t, { 'rule.md': 'mine' }), 'rule.md');

    assert.equal(writeFileIfAllowed({ destination, content: 'theirs', overwrite: false }), OUTCOME.SKIPPED);
    assert.equal(fs.readFileSync(destination, 'utf8'), 'mine');
  });

  it('replaces a file with different content when overwriting was asked for', (t) => {
    const destination = path.join(createSandbox(t, { 'rule.md': 'mine' }), 'rule.md');

    assert.equal(writeFileIfAllowed({ destination, content: 'theirs', overwrite: true }), OUTCOME.UPDATED);
    assert.equal(fs.readFileSync(destination, 'utf8'), 'theirs');
  });

  it('lets unexpected file-system errors through instead of reporting a quiet success', (t) => {
    const destination = path.join(createSandbox(t, { 'rule.md/inside.txt': 'x' }), 'rule.md');

    assert.throws(
      () => writeFileIfAllowed({ destination, content: 'x', overwrite: true }),
      (error) => error.code === 'EISDIR',
    );
  });
});
