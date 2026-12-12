import { OUTCOME } from './outcomes.js';

const EXIT_OK = 0;
const EXIT_FAILURE = 1;

const SYMBOLS = {
  [OUTCOME.CREATED]: '✔',
  [OUTCOME.UPDATED]: '✔',
  [OUTCOME.MERGED]: '✔',
  [OUTCOME.UNCHANGED]: '=',
  [OUTCOME.SKIPPED]: '↷',
  [OUTCOME.FAILED]: '✖',
};

const PHRASES = {
  [OUTCOME.CREATED]: 'created',
  [OUTCOME.UPDATED]: 'updated',
  [OUTCOME.MERGED]: 'merged into your existing file',
  [OUTCOME.UNCHANGED]: 'already up to date',
  [OUTCOME.SKIPPED]: 'left untouched',
  [OUTCOME.FAILED]: 'failed',
};

const CHANGING_OUTCOMES = new Set([OUTCOME.CREATED, OUTCOME.UPDATED, OUTCOME.MERGED]);

export function formatResult({ label, outcome, detail }) {
  const suffix = detail ? ` — ${detail}` : '';
  return `  ${SYMBOLS[outcome]} ${label}: ${PHRASES[outcome]}${suffix}`;
}

export function exitCodeFor(results) {
  return results.some((result) => result.outcome === OUTCOME.FAILED) ? EXIT_FAILURE : EXIT_OK;
}

// The footer only claims what the results prove: no "active!" banner when nothing was installed.
export function formatFooter(results) {
  if (exitCodeFor(results) === EXIT_FAILURE) return ['✖ Installation incomplete — see the errors above.'];

  const hasSkipped = results.some((result) => result.outcome === OUTCOME.SKIPPED);
  const hasChanges = results.some((result) => CHANGING_OUTCOMES.has(result.outcome));
  const lines = [];

  if (hasSkipped) {
    lines.push('Skipped items were left as they are. --force replaces files this tool owns; AGENTS.md is only ever merged.');
  }
  if (hasChanges) lines.push('Done. Start a new agent session so it loads the rules.');
  if (!hasChanges && !hasSkipped) lines.push('Everything is already up to date.');
  return lines;
}
