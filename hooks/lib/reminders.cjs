'use strict';

// One-line digests shared by the prompt and subagent hooks. The full ruleset lives in
// rules/source/core-principles.md; these only keep the key gates in view on every turn.
const CORE_REMINDER =
  'CLEAN PRINCIPLES ACTIVE: Functions ≤ 3 params, SRP, no magic numbers, DRY/KISS/YAGNI, '
  + 'root-cause fixes only (no band-aids/sycophancy), verify after the final edit.';

const WORKFLOW_REMINDER =
  'Read first, check edge cases/failure modes, verify with real checks after the last edit.';

module.exports = { CORE_REMINDER, WORKFLOW_REMINDER };
