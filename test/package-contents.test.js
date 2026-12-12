import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { listFiles } from './support/sandbox.js';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

// Directories whose every file the CLI or the hooks may read from the installed package.
const RUNTIME_DIRECTORIES = ['bin', 'lib', 'hooks', 'skills', 'rules'];
// Files the CLI reads by name rather than by import.
const RUNTIME_FILES = ['.cursor/rules/clean-principles.mdc', 'AGENTS.md', 'CLAUDE.md', 'package.json'];
const DEVELOPMENT_ONLY_PREFIXES = ['test/', 'scripts/', '.github/'];
const SHIPPED_CODE_DIRECTORIES = ['bin', 'lib', 'hooks'];
const RELATIVE_IMPORT = /(?:\bfrom\s+|\brequire\()\s*['"](\.{1,2}\/[^'"]+)['"]/g;

const readPackageJson = () => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

const npmIsAvailable = spawnSync('npm', ['--version']).error === undefined;

// Asks npm what it would publish, so npm's own rules (default includes and excludes) apply.
function listPackedFiles() {
  const result = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout)[0].files.map((file) => file.path);
}

function relativeImportsOf(file) {
  const text = fs.readFileSync(path.join(REPO_ROOT, file), 'utf8');
  return [...text.matchAll(RELATIVE_IMPORT)].map((match) => path.posix.join(path.posix.dirname(file), match[1]));
}

describe('package.json "files"', () => {
  const { files } = readPackageJson();

  it('names no entry twice', () => {
    assert.equal(new Set(files).size, files.length);
  });

  it('names only entries that exist', () => {
    for (const entry of files) assert.ok(fs.existsSync(path.join(REPO_ROOT, entry)), `${entry} does not exist`);
  });
});

describe('npm package contents', { skip: !npmIsAvailable && 'npm is not on PATH' }, () => {
  it('ships every file the CLI and hooks read at run time', () => {
    const packed = new Set(listPackedFiles());
    const required = [
      ...RUNTIME_DIRECTORIES.flatMap((directory) => listFiles(path.join(REPO_ROOT, directory)).map((file) => `${directory}/${file}`)),
      ...RUNTIME_FILES,
    ];

    assert.deepEqual(required.filter((file) => !packed.has(file)), []);
  });

  it('ships every file the shipped code imports', () => {
    const packed = new Set(listPackedFiles());
    const shippedCode = SHIPPED_CODE_DIRECTORIES
      .flatMap((directory) => listFiles(path.join(REPO_ROOT, directory)).map((file) => `${directory}/${file}`))
      .filter((file) => /\.(?:js|cjs|mjs)$/.test(file));
    const missing = shippedCode.flatMap((file) => relativeImportsOf(file).filter((target) => !packed.has(target)));

    assert.ok(shippedCode.length > 0);
    assert.deepEqual(missing, []);
  });

  it('keeps development-only files out of the package', () => {
    const leaked = listPackedFiles().filter((file) => DEVELOPMENT_ONLY_PREFIXES.some((prefix) => file.startsWith(prefix)));

    assert.deepEqual(leaked, []);
  });
});
