import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

const require = createRequire(import.meta.url);
const { rebaseSkillPaths } = require('../lib/rebase-skill-paths.cjs');

describe('rebaseSkillPaths', () => {
  it('points every skill reference at the given directory', () => {
    const text = 'Read skills/clean-code/SKILL.md, then `skills/solid-principles/SKILL.md`.';

    assert.equal(
      rebaseSkillPaths(text, '/opt/plugin/skills'),
      'Read /opt/plugin/skills/clean-code/SKILL.md, then `/opt/plugin/skills/solid-principles/SKILL.md`.',
    );
  });

  it('is idempotent, so applying it to already installed text changes nothing', () => {
    const once = rebaseSkillPaths('See skills/clean-code/SKILL.md', '.agents/skills');

    assert.equal(rebaseSkillPaths(once, '.agents/skills'), once);
  });

  it('leaves references that already sit inside a longer path alone', () => {
    const untouched = [
      '.agents/skills/clean-code/SKILL.md',
      './skills/clean-code/SKILL.md',
      '/abs/skills/clean-code/SKILL.md',
      'myskills/clean-code/SKILL.md',
    ].join('\n');

    assert.equal(rebaseSkillPaths(untouched, '/elsewhere'), untouched);
  });

  it('leaves other text alone', () => {
    const text = 'Skills are listed in skills/README and in skills/clean-code/notes.md.';

    assert.equal(rebaseSkillPaths(text, '/elsewhere'), text);
  });

  it('copies the directory literally, even when it contains replacement patterns', () => {
    const rebased = rebaseSkillPaths('skills/clean-code/SKILL.md', 'C:\\Users\\$&dir\\skills');

    assert.equal(rebased, 'C:\\Users\\$&dir\\skills/clean-code/SKILL.md');
  });
});
