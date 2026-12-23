import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

const require = createRequire(import.meta.url);
const { SKILL_ROUTES, matchSkillRoutes } = require('../hooks/lib/skill-routes.cjs');

const routedSkills = (prompt) => matchSkillRoutes(prompt).map((route) => route.skill).sort();

// Prompts the router must send to a skill. Indonesian ones are included on purpose.
const SHOULD_ROUTE = [
  ['build a production-ready email sender', ['clarify-before-build']],
  ['buatkan fungsi simpel untuk kirim email', ['clarify-before-build']],
  ['buatkan fungsi sederhana untuk hitung diskon', ['clarify-before-build']],
  ['make it work', ['clarify-before-build']],
  ['implement retry with exponential backoff for the client', ['rigorous-engineering']],
  ['write a rootless distroless Dockerfile', ['rigorous-engineering']],
  ['tambahkan whitelist IP untuk webhook', ['rigorous-engineering']],
  ['tolong review kode ini, ada kesalahan', ['rigorous-engineering']],
  ['the checkout test is flaky and sometimes fails', ['rigorous-engineering', 'testing-principles']],
  ['refactor this class to follow SOLID', ['clean-code', 'solid-principles']],
  ['explain dependency injection and polymorphism', ['solid-principles']],
  ['apply the strategy pattern here', ['design-patterns']],
  ['design a hexagonal architecture for billing', ['architecture-principles']],
  ['remove the duplicated code and simplify it', ['dry-kiss-yagni']],
  ['write pytest unit tests with mocks for the repository', ['testing-principles']],
];

// Everyday phrases that contain a keyword in a non-software sense. Each of these used to trigger
// a skill hint with the previous, broader keyword list.
const SHOULD_STAY_SILENT = [
  'add a CSS class to the header',
  'why is the sky blue?',
  'git clean -fd',
  'do a dry run of the deploy',
  'add a dropout layer to the model',
  'clone the repository',
  'clean up the temp files',
  'fix typo in README',
  'rename the button label',
  '',
];

describe('matchSkillRoutes', () => {
  for (const [prompt, expectedSkills] of SHOULD_ROUTE) {
    it(`routes "${prompt}" to ${expectedSkills.join(' + ')}`, () => {
      assert.deepEqual(routedSkills(prompt), expectedSkills);
    });
  }

  for (const prompt of SHOULD_STAY_SILENT) {
    it(`stays silent for "${prompt}"`, () => {
      assert.deepEqual(routedSkills(prompt), []);
    });
  }

  it('tolerates a missing prompt', () => {
    assert.deepEqual(matchSkillRoutes(undefined), []);
    assert.deepEqual(matchSkillRoutes(null), []);
  });

  it('gives the same answer every time it is asked', () => {
    const prompt = 'debug the flaky test';
    assert.deepEqual(routedSkills(prompt), routedSkills(prompt));
  });
});

describe('SKILL_ROUTES', () => {
  it('defines at most one route per skill', () => {
    const skills = SKILL_ROUTES.map((route) => route.skill);
    assert.equal(new Set(skills).size, skills.length);
  });

  it('uses stateless patterns, because a global or sticky regex remembers its last match', () => {
    for (const { skill, patterns } of SKILL_ROUTES) {
      assert.ok(patterns.length > 0, `${skill} has no patterns`);
      for (const pattern of patterns) {
        assert.ok(!pattern.global && !pattern.sticky, `${skill}: ${pattern} must not use the g or y flag`);
      }
    }
  });

  it('phrases every hint conditionally, since keyword matching cannot know the intent', () => {
    for (const { skill, hint } of SKILL_ROUTES) {
      assert.match(hint, /\bif\b/i, `${skill} hint is not conditional`);
    }
  });
});
