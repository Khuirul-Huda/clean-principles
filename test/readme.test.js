import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const README = fs.readFileSync(path.join(REPO_ROOT, 'README.md'), 'utf8');

const EXPLICIT_ANCHOR = /<a id="([\w-]+)"><\/a>/g;
// In-page links, both as HTML (href="#x") and as Markdown ([text](#x)).
const IN_PAGE_LINK = /(?:href="|\]\()#([\w-]+)/g;
// Links to files in this repository, written with a leading "./".
const RELATIVE_FILE_LINK = /(?:href="|src="|\]\()(\.\/[^")\s#]+)/g;

const captureAll = (pattern, text) => [...text.matchAll(pattern)].map((match) => match[1]);

describe('README links', () => {
  it('only links to in-page anchors that exist', () => {
    // GitHub derives heading anchors from emoji-prefixed titles in ways that are easy to get
    // wrong, so every in-page link must target an explicit <a id="..."> instead.
    const anchors = new Set(captureAll(EXPLICIT_ANCHOR, README));
    const links = captureAll(IN_PAGE_LINK, README);

    assert.ok(links.length > 0);
    assert.deepEqual(links.filter((link) => !anchors.has(link)), []);
  });

  it('only links to files that exist in the repository', () => {
    const links = captureAll(RELATIVE_FILE_LINK, README);

    assert.ok(links.length > 0);
    assert.deepEqual(links.filter((link) => !fs.existsSync(path.join(REPO_ROOT, link))), []);
  });
});
