import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { listFiles } from './support/sandbox.js';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKILLS_ROOT = path.join(REPO_ROOT, 'skills');
const PYTHON = 'python3';

// A fence may sit inside a list item, so it can be indented; the closing fence repeats that indent.
const PYTHON_FENCE = /^([ \t]*)```python\n([\s\S]*?)^\1```/gm;

// Parses every block in one interpreter start-up. `-I` keeps the working directory and the
// user's site packages out of the way; nothing is executed, only parsed.
const PARSE_BLOCKS_SCRIPT = [
  'import ast, json, sys',
  'failures = []',
  'for block in json.load(sys.stdin):',
  '    try:',
  '        ast.parse(block["code"])',
  '    except SyntaxError as error:',
  '        failures.append(block["where"] + ": " + str(error))',
  'print(json.dumps(failures))',
].join('\n');

const hasPython = spawnSync(PYTHON, ['--version']).error === undefined;

// Removes the fence's own indentation so the parser sees the code as written, not as an indented block.
function removeIndent(code, indent) {
  return code.split('\n').map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line)).join('\n');
}

function collectPythonBlocks() {
  const markdownFiles = listFiles(SKILLS_ROOT).filter((file) => file.endsWith('.md'));
  return markdownFiles.flatMap((file) => {
    const text = fs.readFileSync(path.join(SKILLS_ROOT, file), 'utf8');
    return [...text.matchAll(PYTHON_FENCE)].map(([, indent, code], index) => ({
      where: `skills/${file} (python block ${index + 1})`,
      code: removeIndent(code, indent),
    }));
  });
}

// Counted straight from the files, so a fence the pattern above misses shows up as a mismatch.
function countPythonFenceOpenings() {
  return listFiles(SKILLS_ROOT)
    .filter((file) => file.endsWith('.md'))
    .map((file) => fs.readFileSync(path.join(SKILLS_ROOT, file), 'utf8').split('\n'))
    .flat()
    .filter((line) => /^\s*```python\s*$/.test(line)).length;
}

describe('skill examples', () => {
  it('are all found: the pattern misses no python fence', () => {
    const found = collectPythonBlocks().length;

    assert.ok(found > 0, 'the fence pattern no longer matches anything');
    assert.equal(found, countPythonFenceOpenings());
  });

  it('are syntactically valid python, so an agent never copies a broken example', { skip: !hasPython && `${PYTHON} is not installed` }, () => {
    const result = spawnSync(PYTHON, ['-I', '-c', PARSE_BLOCKS_SCRIPT], {
      input: JSON.stringify(collectPythonBlocks()),
      encoding: 'utf8',
    });

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), []);
  });
});
