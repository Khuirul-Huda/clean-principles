import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { listFiles } from './support/sandbox.js';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

// The repository's own rules (CLAUDE.md, section 3): at most 300 lines per file.
const MAX_LINES_PER_FILE = 300;
const CODE_DIRECTORIES = ['bin', 'lib', 'hooks', 'scripts', 'test'];
const CODE_FILE = /\.(?:js|cjs|mjs)$/;

// A catch block with nothing between its braces: the failure disappears without a trace. It is a
// text match, so a comment spelling out such a block would be flagged too; reword it instead.
const EMPTY_CATCH = /catch\s*(?:\([^)]*\))?\s*\{\s*\}/;

function filesIn(directory) {
  return listFiles(path.join(REPO_ROOT, directory)).map((file) => `${directory}/${file}`);
}

const codeFiles = CODE_DIRECTORIES.flatMap(filesIn).filter((file) => CODE_FILE.test(file));
const documentFiles = [...filesIn('skills').filter((file) => file.endsWith('.md')), 'rules/source/core-principles.md'];

const readRepoFile = (relativePath) => fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8');

function countLines(text) {
  const lines = text.split('\n');
  return text.endsWith('\n') ? lines.length - 1 : lines.length;
}

describe('the repository follows its own rules', () => {
  it('finds code and documents to check', () => {
    assert.ok(codeFiles.length > 0);
    assert.ok(documentFiles.length > 0);
  });

  for (const file of [...codeFiles, ...documentFiles]) {
    it(`${file} has at most ${MAX_LINES_PER_FILE} lines`, () => {
      const lineCount = countLines(readRepoFile(file));

      assert.ok(lineCount <= MAX_LINES_PER_FILE, `${lineCount} lines`);
    });
  }

  it('has no empty catch block in its code', () => {
    const offenders = codeFiles.filter((file) => EMPTY_CATCH.test(readRepoFile(file)));

    assert.deepEqual(offenders, []);
  });
});
