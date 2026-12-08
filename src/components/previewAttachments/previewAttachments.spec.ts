import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../scripts/spec-harness.ts');
const code = harness.transformFileSync(path.join(__dirname, 'previewAttachments.tsx'), {
  plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
})?.code;
assert.ok(code);

interface Container { remove: () => void }
let mode: 'offline' | 'render-error' | 'online' = 'offline';
let attempts = 0;
let close: (() => void) | undefined;
let unmounts = 0;
const containers = new Set<Container>();
const alerts: string[] = [];
const errors: unknown[] = [];
const createRoot = () => ({
  render: (child: { props: { onClose: () => void } }) => {
    close = child.props.onClose;
    if (mode === 'render-error') throw new Error('render failed');
  },
  unmount: () => { unmounts++; },
});
const moduleLike = { exports: {} };
new Function('module', 'exports', 'require', 'document', '_l', 'alert', 'console', code)(
  moduleLike, moduleLike.exports,
  (request: string) => {
    if (request === 'src/common/theme/createRootWithAntdConfig') return createRoot;
    if (request === 'src/pages/kc/common/AttachmentsPreview') {
      attempts++;
      if (mode === 'offline') throw new Error('chunk unavailable');
      return () => null;
    }
    return require(request);
  }, {
    createElement: () => {
      const container = { remove: () => containers.delete(container) };
      return container;
    },
    body: { appendChild: (container: Container) => containers.add(container) },
  }, (text: string) => text, (message: string) => alerts.push(message), { error: (error: unknown) => errors.push(error) },
);
const { default: preview } = moduleLike.exports as { default: (options: { closeCallback: () => void }) => Promise<void> };

async function run() {
  let closes = 0;
  const options = { closeCallback: () => { closes++; } };
  await preview(options);
  assert.deepEqual([alerts.length, closes, containers.size], [1, 1, 0]);
  assert.match(alerts[0]!, /重新打开预览/);
  mode = 'render-error';
  await preview(options);
  assert.deepEqual([alerts.length, closes, containers.size, unmounts], [2, 2, 0, 1]);
  mode = 'online';
  await preview(options);
  assert.deepEqual([attempts, errors.length, closes, containers.size], [3, 2, 2, 1]);
  close?.();
  close?.();
  assert.deepEqual([closes, containers.size, unmounts], [3, 0, 2]);
  await preview(options);
  close?.();
  assert.deepEqual([closes, containers.size, unmounts], [4, 0, 3]);
}
void run();
