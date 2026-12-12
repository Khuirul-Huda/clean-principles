import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { SKILL_ROUTES } = require('../hooks/lib/skill-routes.cjs');

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKILLS_ROOT = path.join(REPO_ROOT, 'skills');

// Limits of the Agent Skills format, which every loader of these files has to honour.
const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 1024;

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/;
const REFERENCE_FILE = /\breferences\/[\w.-]+\.md\b/g;

const readRepoFile = (relativePath) => fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8');
const skillNames = fs.readdirSync(SKILLS_ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

// Deliberately minimal: one "key: value" per line. Several agents read this block with a small
// parser, so a wrapped or nested value that a full YAML parser accepts could still break there.
function parseFrontmatter(text) {
  const match = text.match(FRONTMATTER);
  if (!match) return null;

  const fields = {};
  for (const line of match[1].split('\n')) {
    const separatorIndex = line.indexOf(':');
    assert.ok(separatorIndex > 0, `frontmatter line is not "key: value": ${line}`);
    fields[line.slice(0, separatorIndex).trim()] = line.slice(separatorIndex + 1).trim();
  }
  return fields;
}

describe('skills', () => {
  it('are routed by the prompt hook, one route each and no route for a missing skill', () => {
    assert.deepEqual(SKILL_ROUTES.map((route) => route.skill).sort(), skillNames);
  });

  for (const name of skillNames) {
    describe(name, () => {
      const skillFile = path.join('skills', name, 'SKILL.md');

      it('has a SKILL.md with frontmatter that names the directory', () => {
        const frontmatter = parseFrontmatter(readRepoFile(skillFile));

        assert.ok(frontmatter, 'no frontmatter block');
        assert.equal(frontmatter.name, name);
        assert.match(frontmatter.name, SKILL_NAME_PATTERN);
        assert.ok(frontmatter.name.length <= MAX_NAME_LENGTH);
      });

      it('describes when to use it, within the length limit', () => {
        const { description } = parseFrontmatter(readRepoFile(skillFile));

        assert.match(description, /^Use when /);
        assert.ok(description.length <= MAX_DESCRIPTION_LENGTH, `${description.length} characters`);
      });

      it('is listed in the always-on rules and linked from the README', () => {
        assert.ok(readRepoFile('rules/source/core-principles.md').includes(`skills/${name}/SKILL.md`));
        assert.ok(readRepoFile('README.md').includes(`skills/${name}`));
      });

      it('only mentions reference files that exist', () => {
        const mentioned = readRepoFile(skillFile).match(REFERENCE_FILE) ?? [];

        for (const reference of mentioned) {
          assert.ok(fs.existsSync(path.join(SKILLS_ROOT, name, reference)), `${reference} is missing`);
        }
      });
    });
  }
});
