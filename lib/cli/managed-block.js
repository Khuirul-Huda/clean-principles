import { OUTCOME } from './outcomes.js';

export const BLOCK_BEGIN = '<!-- clean-principles:begin -->';
export const BLOCK_END = '<!-- clean-principles:end -->';

// First line of the unmarked, whole-file copies that earlier versions of this CLI wrote.
export const LEGACY_HEADING = '# Clean Principles — Active Coding Standards & Quality Gates';

export class ManagedBlockError extends Error {}

function renderBlock(body) {
  return `${BLOCK_BEGIN}\n${body.trim()}\n${BLOCK_END}`;
}

function appendBlock(existingText, block) {
  if (existingText.includes(LEGACY_HEADING)) {
    return {
      text: existingText,
      outcome: OUTCOME.SKIPPED,
      note: 'already holds an unmanaged copy of the rules; delete that copy and re-run to convert it',
    };
  }
  const leadingText = existingText.trim() === '' ? '' : `${existingText.trimEnd()}\n\n`;
  return { text: `${leadingText}${block}\n`, outcome: OUTCOME.MERGED };
}

function replaceBlock({ existingText, block, beginIndex, endIndex }) {
  const text = existingText.slice(0, beginIndex) + block + existingText.slice(endIndex + BLOCK_END.length);
  return { text, outcome: text === existingText ? OUTCOME.UNCHANGED : OUTCOME.UPDATED };
}

/**
 * Puts the rules into a shared instruction file without touching anything the user wrote:
 * only the text between the markers is ever replaced. Pass `null` when the file does not exist.
 */
export function mergeManagedBlock(existingText, body) {
  const block = renderBlock(body);
  if (existingText === null) return { text: `${block}\n`, outcome: OUTCOME.CREATED };

  const beginIndex = existingText.indexOf(BLOCK_BEGIN);
  const endIndex = existingText.indexOf(BLOCK_END);
  const hasNoMarkers = beginIndex === -1 && endIndex === -1;
  if (hasNoMarkers) return appendBlock(existingText, block);

  const hasUnbalancedMarkers = beginIndex === -1 || endIndex < beginIndex;
  if (hasUnbalancedMarkers) {
    throw new ManagedBlockError(`unbalanced ${BLOCK_BEGIN} / ${BLOCK_END} markers; fix or remove them and re-run`);
  }
  return replaceBlock({ existingText, block, beginIndex, endIndex });
}
