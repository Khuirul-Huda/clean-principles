'use strict';

// The rules text refers to skills as "skills/<name>/SKILL.md", which is the layout of this
// repository and of the plugin root. Other layouts need that prefix rewritten: the CLI installs
// skills under ".agents/skills", and the SessionStart hook hands the agent absolute paths.
//
// The lookbehind skips references that are already part of a longer path, which keeps the
// rewrite idempotent (".agents/skills/x/SKILL.md" is left alone).
const SKILL_FILE_REFERENCE = /(?<![\w./\\-])skills\/([a-z0-9-]+)\/SKILL\.md/g;

function rebaseSkillPaths(text, skillsDirectory) {
  return text.replace(
    SKILL_FILE_REFERENCE,
    (_reference, skillName) => `${skillsDirectory}/${skillName}/SKILL.md`,
  );
}

module.exports = { rebaseSkillPaths };
