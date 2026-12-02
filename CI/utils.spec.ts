const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const {
  findEntryMap,
  getEntryFromHtml,
  getEntryName,
  htmlTemplatesPath,
}: {
  findEntryMap(type?: string): Record<string, string>;
  getEntryFromHtml(filename: string, type?: string): { src: string | null } | undefined;
  getEntryName(src: string, filename: string): string;
  htmlTemplatesPath: string;
} = require('./utils.ts');

const templates = fs.readdirSync(htmlTemplatesPath).filter(filename => filename.endsWith('.html'));

for (const type of [undefined, 'index', 'single', 'singleExtractModules']) {
  const expected = Object.fromEntries(
    templates.flatMap(filename => {
      const src = getEntryFromHtml(filename, type)?.src;
      return src ? [[getEntryName(src, filename), src]] : [];
    }),
  );
  const actual = findEntryMap(type);
  assert.ok(Object.keys(expected).length > 0);
  assert.deepEqual(actual, expected, `Only HTML templates should supply ${type ?? 'unfiltered'} entries`);
  assert.ok(Object.keys(actual).every(name => !/^README-/i.test(name)));
}

console.log('findEntryMap HTML-only entry discovery passed');
