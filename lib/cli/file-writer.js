import fs from 'node:fs';
import path from 'node:path';
import { OUTCOME } from './outcomes.js';

function readIfExists(filePath) {
  try {
    return fs.readFileSync(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function writeFile(destination, bytes) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, bytes);
}

/**
 * Writes `content` unless an equal or protected file is already there, and reports what happened
 * so the summary never claims more than was done.
 */
export function writeFileIfAllowed({ destination, content, overwrite }) {
  const incoming = Buffer.from(content);
  const existing = readIfExists(destination);

  if (existing === null) {
    writeFile(destination, incoming);
    return OUTCOME.CREATED;
  }
  if (existing.equals(incoming)) return OUTCOME.UNCHANGED;
  if (!overwrite) return OUTCOME.SKIPPED;

  writeFile(destination, incoming);
  return OUTCOME.UPDATED;
}
