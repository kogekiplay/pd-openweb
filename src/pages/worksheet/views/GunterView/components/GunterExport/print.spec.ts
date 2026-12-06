const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { transformFileSync } = require('../../../../../../../scripts/spec-harness.ts');

const { code } = transformFileSync(path.join(__dirname, 'print.ts'));
const execute = new Function('exports', 'require', 'document', 'Image', 'window', 'setTimeout', code);
function fixture({ validBlob = true } = {}) {
  const saved: Array<{ blob: Blob; title: string }> = [];
  const draws: unknown[][] = [];
  const elements = [
    '.gunterDirectoryHeader',
    '.gunterGroupingScroller',
    '.gunterChartHeader .headerScroll',
    '.gunterChartScroller',
  ];
  const images: ControlledImage[] = [];
  const encoded = new Blob(['gantt']);
  let closed = 0;
  class ControlledImage {
    source = '';
    onload?: () => void;
    onerror?: () => void;
    set src(value: string) {
      this.source = value;
      images.push(this);
    }
  }
  const stubs: Record<string, unknown> = {
    'dom-to-image': { toPng: async (el: { src: string }) => el.src },
    'file-saver': { saveAs: (blob: Blob, title: string) => saved.push({ blob, title }) },
  };
  const document = {
    querySelector: (selector: string) => ({
      src: selector,
      offsetWidth: 10 + elements.indexOf(selector),
      offsetHeight: 20 + elements.indexOf(selector),
    }),
    createElement: () => ({
      getContext: () => ({ drawImage: (...args: unknown[]) => draws.push(args) }),
      toBlob: (callback: (blob: Blob | null) => void) => callback(validBlob ? encoded : null),
    }),
  };
  const exports: { default?: (name: string) => Promise<boolean> } = {};
  execute(
    exports,
    (name: string) => stubs[name],
    document,
    ControlledImage,
    {
      close: () => {
        closed++;
      },
    },
    queueMicrotask,
  );
  assert.ok(exports.default);
  return { print: exports.default, saved, draws, encoded, images, closeCount: () => closed };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test('a decode failure rejects without composing or saving any image', async () => {
  const { print, saved, draws, images, closeCount } = fixture();
  const exported = print('Gantt');
  await settle();
  assert.equal(images.length, 4);
  for (const [index, image] of images.entries()) index === 2 ? image.onerror?.() : image.onload?.();
  await assert.rejects(exported, /Could not decode/);
  assert.deepEqual(saved, []);
  assert.deepEqual(draws, []);
  assert.equal(closeCount(), 0);
});

test('a complete export settles after one save and an ineffective close', async () => {
  const { print, saved, draws, encoded, images, closeCount } = fixture();
  const exported = print('Gantt');
  await settle();
  assert.equal(images.length, 4);
  for (const image of images.slice().reverse()) image.onload?.();
  assert.equal(await exported, false);
  assert.deepEqual(
    draws.map(([image, ...coordinates]) => [image, coordinates]),
    [
      [images[0], [0, 0, 10, 20]],
      [images[1], [0, 20, 11, 21]],
      [images[2], [10, 0, 12, 22]],
      [images[3], [10, 22, 13, 23]],
    ],
  );
  assert.deepEqual(saved, [{ blob: encoded, title: 'Gantt' }]);
  assert.equal(closeCount(), 1);
});

test('a canvas encoding failure rejects before download', async () => {
  const { print, saved, images, closeCount } = fixture({ validBlob: false });
  const exported = print('Gantt');
  await settle();
  for (const image of images) image.onload?.();
  await assert.rejects(exported, /Could not encode/);
  assert.deepEqual(saved, []);
  assert.equal(closeCount(), 0);
});
