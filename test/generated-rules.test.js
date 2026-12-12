import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readRulesSource, renderGeneratedFiles } from '../scripts/build-rules.mjs';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

// These files are loaded into every session, so their size is a recurring cost. Raise the budget
// on purpose, together with the rules text, never as a side effect of an edit.
const ALWAYS_ON_BUDGET_BYTES = 10_000;

const SAMPLE_SOURCE = '# Title\n\nBody.\n\n\n';

const findGenerated = (files, relativePath) => files.find((file) => file.relativePath === relativePath);

describe('generated rules', () => {
  const generated = renderGeneratedFiles(readRulesSource());

  for (const { relativePath, content } of generated) {
    it(`${relativePath} matches the single source of truth (run "npm run build" if not)`, () => {
      assert.equal(fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8'), content);
    });

    it(`${relativePath} fits the always-on budget`, () => {
      assert.ok(Buffer.byteLength(content) <= ALWAYS_ON_BUDGET_BYTES, `${Buffer.byteLength(content)} bytes`);
    });
  }

  it('gives Claude Code, Codex and Gemini exactly the same text', () => {
    const [agents, claude] = ['AGENTS.md', 'CLAUDE.md'].map((file) => findGenerated(generated, file).content);

    assert.equal(agents, claude);
  });

  it('marks every output as generated so nobody edits it by hand', () => {
    for (const { relativePath, content } of generated) {
      assert.match(content, /GENERATED from rules\/source\/core-principles\.md/, relativePath);
    }
  });
});

describe('renderGeneratedFiles', () => {
  const files = renderGeneratedFiles(SAMPLE_SOURCE);

  it('adds the frontmatter each host needs, and none where it must not be', () => {
    assert.ok(findGenerated(files, 'rules/core-principles.md').content.startsWith('---\ntrigger: always_on\n---\n'));
    assert.match(findGenerated(files, '.cursor/rules/clean-principles.mdc').content, /^---\n[\s\S]*alwaysApply: true\n---\n/);
    assert.ok(findGenerated(files, 'AGENTS.md').content.startsWith('<!-- GENERATED'));
    assert.ok(findGenerated(files, 'CLAUDE.md').content.startsWith('<!-- GENERATED'));
  });

  it('ends every output with exactly one newline after the body', () => {
    for (const { content } of files) assert.ok(content.endsWith('\n\nBody.\n'), JSON.stringify(content.slice(-12)));
  });
});
