import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { VERSIONED_MANIFESTS, findVersionDrift, syncVersions } from '../scripts/sync-versions.mjs';
import { createSandbox, writeFiles } from './support/sandbox.js';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKILLS_ROOT = path.join(REPO_ROOT, 'skills');

const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8'));
const exists = (relativePath) => fs.existsSync(path.join(REPO_ROOT, relativePath));

// Display name of each skill, as it appears in every manifest description. The count check below
// forces this list (and therefore every description) to be updated when a skill is added.
const SKILL_DISPLAY_NAMES = [
  'SOLID', 'Clean Code', 'DRY/KISS/YAGNI', 'Design Patterns',
  'Architecture', 'Testing', 'Rigorous Engineering', 'Clarify Before Build',
];
const DESCRIBED_FILES = [
  'package.json', 'plugin.json', 'gemini-extension.json', '.claude-plugin/plugin.json',
  '.claude-plugin/marketplace.json', '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json',
  '.github/plugin/marketplace.json',
];

const PLUGIN_MANIFESTS = [
  'plugin.json', 'gemini-extension.json', '.claude-plugin/plugin.json',
  '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json',
];
const PATH_FIELDS = ['skills', 'hooks', 'rules', 'contextFileName'];

const HOOKS_CONFIG = 'hooks/claude-codex-hooks.json';
const HOOK_SCRIPT_REFERENCE = /hooks[\\/]([\w.-]+\.cjs)/;

const FIXTURE_OLD_VERSION = '1.0.0';
const FIXTURE_NEW_VERSION = '3.4.5';

function collectDescriptions(document) {
  const nested = (document.plugins ?? []).map((plugin) => plugin.description);
  return [document.description, ...nested].filter((description) => description !== undefined);
}

// Builds {plugins:[{version}]} from ['plugins', 0, 'version'] so the fixture mirrors each manifest.
function documentWithVersionAt(versionPath, version) {
  return versionPath.reduceRight((inner, key) => (typeof key === 'number' ? [inner] : { [key]: inner }), version);
}

function hookScriptsIn(config) {
  return Object.values(config.hooks)
    .flatMap((groups) => groups.flatMap((group) => group.hooks));
}

describe('version sync', () => {
  it('has every manifest on the package.json version', () => {
    assert.deepEqual(findVersionDrift(), []);
  });

  it('rewrites only drifted manifests, keeps them valid JSON, and settles after one run', (t) => {
    const fixtureRoot = createSandbox(t);
    writeFiles(fixtureRoot, { 'package.json': JSON.stringify({ version: FIXTURE_NEW_VERSION }) });
    for (const { file, versionPath } of VERSIONED_MANIFESTS) {
      const document = documentWithVersionAt(versionPath, FIXTURE_OLD_VERSION);
      writeFiles(fixtureRoot, { [file]: `${JSON.stringify(document, null, 2)}\n` });
    }

    const drifted = syncVersions(fixtureRoot);

    assert.equal(drifted.length, VERSIONED_MANIFESTS.length);
    assert.deepEqual(findVersionDrift(fixtureRoot), []);
    for (const { file, versionPath } of VERSIONED_MANIFESTS) {
      const text = fs.readFileSync(path.join(fixtureRoot, file), 'utf8');
      const expected = `${JSON.stringify(documentWithVersionAt(versionPath, FIXTURE_NEW_VERSION), null, 2)}\n`;
      assert.equal(text, expected, file);
    }
    assert.deepEqual(syncVersions(fixtureRoot), []);
  });

  it('reports a manifest that has no version at all', (t) => {
    const fixtureRoot = createSandbox(t);
    writeFiles(fixtureRoot, { 'package.json': JSON.stringify({ version: FIXTURE_NEW_VERSION }) });
    for (const { file, versionPath } of VERSIONED_MANIFESTS) {
      writeFiles(fixtureRoot, { [file]: JSON.stringify(documentWithVersionAt(versionPath, FIXTURE_NEW_VERSION)) });
    }
    writeFiles(fixtureRoot, { 'plugin.json': JSON.stringify({ name: 'no version here' }) });

    assert.deepEqual(findVersionDrift(fixtureRoot).map(({ file, found }) => [file, found]), [['plugin.json', undefined]]);
  });
});

describe('manifest contents', () => {
  for (const file of PLUGIN_MANIFESTS) {
    it(`${file}: every path it points at exists`, () => {
      const manifest = readJson(file);
      const fields = PATH_FIELDS.filter((field) => field in manifest);

      assert.ok(fields.length > 0, `${file} points at nothing`);
      for (const field of fields) assert.ok(exists(manifest[field]), `${file}: ${field} -> ${manifest[field]}`);
    });
  }

  it('marketplace files point at this repository layout', () => {
    assert.ok(exists(readJson('.github/plugin/marketplace.json').plugins[0].skills));
    assert.ok(exists(readJson('.claude-plugin/marketplace.json').plugins[0].source));
  });

  it('lists a display name for every skill directory', () => {
    const skillCount = fs.readdirSync(SKILLS_ROOT, { withFileTypes: true }).filter((entry) => entry.isDirectory()).length;

    assert.equal(SKILL_DISPLAY_NAMES.length, skillCount, 'add the new skill to SKILL_DISPLAY_NAMES and to every description');
  });

  for (const file of DESCRIBED_FILES) {
    it(`${file}: the description names every skill`, () => {
      const descriptions = collectDescriptions(readJson(file));

      assert.ok(descriptions.length > 0, `${file} has no description`);
      for (const description of descriptions) {
        for (const displayName of SKILL_DISPLAY_NAMES) assert.ok(description.includes(displayName), `${file} misses "${displayName}"`);
      }
    });
  }
});

describe('hook configuration', () => {
  const config = readJson(HOOKS_CONFIG);

  it('points both the POSIX and the Windows command at the same, existing script', () => {
    const entries = hookScriptsIn(config);

    assert.ok(entries.length > 0);
    for (const { command, commandWindows } of entries) {
      const [posixScript, windowsScript] = [command, commandWindows].map((text) => text.match(HOOK_SCRIPT_REFERENCE)?.[1]);
      assert.ok(posixScript, `no script in: ${command}`);
      assert.equal(windowsScript, posixScript);
      assert.ok(exists(path.join('hooks', posixScript)), `${posixScript} is missing`);
    }
  });

  it('wires up every hook script that ships, so none is left orphaned', () => {
    const wired = new Set(hookScriptsIn(config).map(({ command }) => command.match(HOOK_SCRIPT_REFERENCE)[1]));
    const shipped = fs.readdirSync(path.join(REPO_ROOT, 'hooks')).filter((name) => name.endsWith('.cjs'));

    assert.deepEqual([...wired].sort(), shipped.sort());
  });
});
