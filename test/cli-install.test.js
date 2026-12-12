import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BLOCK_BEGIN, BLOCK_END } from '../lib/cli/managed-block.js';
import { createSandbox, listFiles, runScript } from './support/sandbox.js';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLI = path.join(REPO_ROOT, 'bin', 'cli.js');
const SKILLS_ROOT = path.join(REPO_ROOT, 'skills');
const INSTALLED_SKILLS = '.agents/skills';
const CURSOR_RULE = '.cursor/rules/clean-principles.mdc';

const EXIT_FAILURE = 1;
const EXIT_USAGE = 2;

const skillNames = fs.readdirSync(SKILLS_ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

// A skill path with no directory in front of it: it only resolves inside this repository, so in
// an installed project it would dangle.
const BARE_SKILL_REFERENCE = /(?<![\w./\\-])skills\/[a-z0-9-]+\/SKILL\.md/;
const INSTALLED_SKILL_REFERENCE = /\.agents\/skills\/([a-z0-9-]+)\/SKILL\.md/g;

const runCli = (directory, ...args) => runScript({ script: CLI, args, cwd: directory });
const readText = (directory, relativePath) => fs.readFileSync(path.join(directory, relativePath), 'utf8');
const countOccurrences = (text, needle) => text.split(needle).length - 1;

function snapshot(directory) {
  return Object.fromEntries(listFiles(directory).map((file) => [file, readText(directory, file)]));
}

describe('npx clean-principles: fresh install', () => {
  it('writes the rules, the Cursor rule and every skill file, references included', (t) => {
    const project = createSandbox(t);
    const result = runCli(project);

    assert.equal(result.status, 0, result.stderr);
    const installed = listFiles(project);
    const expectedSkillFiles = listFiles(SKILLS_ROOT).map((file) => `${INSTALLED_SKILLS}/${file}`);
    assert.deepEqual(installed, ['AGENTS.md', CURSOR_RULE, ...expectedSkillFiles].sort());
    assert.match(result.stdout, new RegExp(`\\(${skillNames.length} skills\\)`));
  });

  for (const ruleFile of ['AGENTS.md', CURSOR_RULE]) {
    it(`${ruleFile} points only at skill files that exist in the project`, (t) => {
      const project = createSandbox(t);
      runCli(project);
      const text = readText(project, ruleFile);

      assert.doesNotMatch(text, BARE_SKILL_REFERENCE);
      const referenced = [...text.matchAll(INSTALLED_SKILL_REFERENCE)].map((match) => match[1]);
      assert.deepEqual([...new Set(referenced)].sort(), skillNames);
      for (const name of referenced) {
        assert.ok(fs.existsSync(path.join(project, INSTALLED_SKILLS, name, 'SKILL.md')), name);
      }
    });
  }

  it('installs into the directory given as an argument and nowhere else', (t) => {
    const workingDirectory = createSandbox(t);
    runCli(workingDirectory, 'nested/app');

    assert.ok(fs.existsSync(path.join(workingDirectory, 'nested', 'app', 'AGENTS.md')));
    assert.ok(!fs.existsSync(path.join(workingDirectory, 'AGENTS.md')));
  });

  const partCases = [
    { flag: '--agents-only', files: ['AGENTS.md'] },
    { flag: '--cursor-only', files: [CURSOR_RULE] },
  ];
  for (const { flag, files } of partCases) {
    it(`${flag} installs only ${files[0]}`, (t) => {
      const project = createSandbox(t);

      assert.equal(runCli(project, flag).status, 0);
      assert.deepEqual(listFiles(project), files);
    });
  }

  it('--skills-only installs nothing outside the skills directory', (t) => {
    const project = createSandbox(t);

    assert.equal(runCli(project, '--skills-only').status, 0);
    assert.ok(listFiles(project).every((file) => file.startsWith(`${INSTALLED_SKILLS}/`)));
  });
});

describe('npx clean-principles: existing projects', () => {
  it('is idempotent: a second run reports everything up to date and changes nothing', (t) => {
    const project = createSandbox(t);
    runCli(project);
    const before = snapshot(project);

    const second = runCli(project);

    assert.equal(second.status, 0);
    assert.equal(countOccurrences(second.stdout, ': already up to date'), 3);
    assert.deepEqual(snapshot(project), before);
  });

  it('merges into an existing AGENTS.md and keeps the user text, even with --force', (t) => {
    const userText = '# My project\n\nAlways use tabs.\n';
    const project = createSandbox(t, { 'AGENTS.md': userText });

    assert.match(runCli(project).stdout, /AGENTS\.md: merged/);
    runCli(project, '--force');

    const merged = readText(project, 'AGENTS.md');
    assert.ok(merged.startsWith(userText.trimEnd()));
    assert.equal(countOccurrences(merged, BLOCK_BEGIN), 1);
    assert.equal(countOccurrences(merged, BLOCK_END), 1);
  });

  it('refreshes only the managed block and keeps text on both sides of it', (t) => {
    const stale = `# Mine\n\n${BLOCK_BEGIN}\nold rules\n${BLOCK_END}\n\nMy footer\n`;
    const project = createSandbox(t, { 'AGENTS.md': stale });

    assert.match(runCli(project).stdout, /AGENTS\.md: updated/);

    const text = readText(project, 'AGENTS.md');
    assert.ok(text.startsWith('# Mine\n\n'));
    assert.ok(text.endsWith('\n\nMy footer\n'));
    assert.doesNotMatch(text, /old rules/);
  });

  it('leaves a manually copied AGENTS.md alone and explains why', (t) => {
    const copiedByHand = fs.readFileSync(path.join(REPO_ROOT, 'AGENTS.md'), 'utf8');
    const project = createSandbox(t, { 'AGENTS.md': copiedByHand });

    const result = runCli(project);

    assert.equal(result.status, 0);
    assert.equal(readText(project, 'AGENTS.md'), copiedByHand);
    assert.match(result.stdout, /AGENTS\.md: left untouched — .*unmanaged copy/);
  });

  it('keeps locally edited skill files unless --force is given', (t) => {
    const project = createSandbox(t);
    runCli(project);
    const edited = path.join(project, INSTALLED_SKILLS, 'clean-code', 'SKILL.md');
    fs.appendFileSync(edited, '\nLOCAL EDIT\n');

    const kept = runCli(project);
    assert.equal(kept.status, 0);
    assert.match(kept.stdout, /left untouched/);
    assert.match(fs.readFileSync(edited, 'utf8'), /LOCAL EDIT/);

    const forced = runCli(project, '--force');
    assert.match(forced.stdout, /updated/);
    assert.doesNotMatch(fs.readFileSync(edited, 'utf8'), /LOCAL EDIT/);
  });
});

describe('npx clean-principles: failures and usage errors', () => {
  it('rejects an unknown option with exit code 2 and writes nothing', (t) => {
    const project = createSandbox(t);
    const result = runCli(project, '--skill-only');

    assert.equal(result.status, EXIT_USAGE);
    assert.match(result.stderr, /Unknown option: --skill-only/);
    assert.deepEqual(listFiles(project), []);
  });

  it('rejects a second positional argument with exit code 2', (t) => {
    assert.equal(runCli(createSandbox(t), 'one', 'two').status, EXIT_USAGE);
  });

  it('exits 1 on unbalanced markers, keeps the file, and still installs the other parts', (t) => {
    const broken = `${BLOCK_BEGIN}\nhalf a block\n`;
    const project = createSandbox(t, { 'AGENTS.md': broken });

    const result = runCli(project);

    assert.equal(result.status, EXIT_FAILURE);
    assert.match(result.stdout, /✖ AGENTS\.md: failed — unbalanced/);
    assert.match(result.stdout, /Installation incomplete/);
    assert.doesNotMatch(result.stdout, /Done\./);
    assert.equal(readText(project, 'AGENTS.md'), broken);
    assert.ok(fs.existsSync(path.join(project, INSTALLED_SKILLS, 'clean-code', 'SKILL.md')));
  });

  it('exits 1 when a file-system error blocks one part, and still installs the others', (t) => {
    const project = createSandbox(t, { 'AGENTS.md/placeholder.txt': 'x' });

    const result = runCli(project);

    assert.equal(result.status, EXIT_FAILURE);
    assert.match(result.stdout, /✖ AGENTS\.md: failed — EISDIR/);
    assert.ok(fs.existsSync(path.join(project, CURSOR_RULE)));
  });

  it('prints the package version and a usage text', (t) => {
    const project = createSandbox(t);
    const { version } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

    assert.equal(runCli(project, '--version').stdout.trim(), `v${version}`);
    const help = runCli(project, '--help');
    assert.equal(help.status, 0);
    assert.match(help.stdout, /Usage:/);
  });
});
