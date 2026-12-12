#!/usr/bin/env node

/**
 * Keeps every plugin manifest on the version declared in package.json.
 *
 *   npm run sync:versions   -> rewrite manifests that drifted
 *   npm run check           -> exit 1 if any manifest drifted (runs with --check)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Where each manifest keeps its version, as a path of keys/indexes from the document root.
export const VERSIONED_MANIFESTS = [
  { file: 'plugin.json', versionPath: ['version'] },
  { file: 'gemini-extension.json', versionPath: ['version'] },
  { file: '.claude-plugin/plugin.json', versionPath: ['version'] },
  { file: '.claude-plugin/marketplace.json', versionPath: ['plugins', 0, 'version'] },
  { file: '.codex-plugin/plugin.json', versionPath: ['version'] },
  { file: '.cursor-plugin/plugin.json', versionPath: ['version'] },
];

function readJson(repositoryRoot, file) {
  return JSON.parse(fs.readFileSync(path.join(repositoryRoot, file), 'utf8'));
}

function getAt(document, keys) {
  return keys.reduce((node, key) => node?.[key], document);
}

function setAt({ document, keys, value }) {
  const parent = getAt(document, keys.slice(0, -1));
  parent[keys[keys.length - 1]] = value;
}

export function readPackageVersion(repositoryRoot = REPOSITORY_ROOT) {
  return readJson(repositoryRoot, 'package.json').version;
}

/** Lists every manifest whose version differs from package.json. */
export function findVersionDrift(repositoryRoot = REPOSITORY_ROOT) {
  const expected = readPackageVersion(repositoryRoot);
  return VERSIONED_MANIFESTS
    .map(({ file, versionPath }) => ({
      file,
      expected,
      found: getAt(readJson(repositoryRoot, file), versionPath),
    }))
    .filter(({ found }) => found !== expected);
}

export function syncVersions(repositoryRoot = REPOSITORY_ROOT) {
  const expected = readPackageVersion(repositoryRoot);
  const drifted = findVersionDrift(repositoryRoot);

  for (const { file } of drifted) {
    const { versionPath } = VERSIONED_MANIFESTS.find((manifest) => manifest.file === file);
    const document = readJson(repositoryRoot, file);
    setAt({ document, keys: versionPath, value: expected });
    fs.writeFileSync(path.join(repositoryRoot, file), `${JSON.stringify(document, null, 2)}\n`);
  }
  return drifted;
}

function runCheck() {
  const drifted = findVersionDrift();
  if (drifted.length === 0) {
    console.log(`All manifests are on version ${readPackageVersion()}.`);
    return 0;
  }
  for (const { file, found, expected } of drifted) {
    console.error(`${file}: version ${found ?? '(missing)'} should be ${expected}`);
  }
  console.error('Run "npm run sync:versions" to fix.');
  return 1;
}

function runSync() {
  const drifted = syncVersions();
  for (const { file, found, expected } of drifted) console.log(`${file}: ${found ?? '(missing)'} -> ${expected}`);
  if (drifted.length === 0) console.log('Nothing to change.');
  return 0;
}

const isEntryPoint = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntryPoint) process.exitCode = process.argv.includes('--check') ? runCheck() : runSync();
