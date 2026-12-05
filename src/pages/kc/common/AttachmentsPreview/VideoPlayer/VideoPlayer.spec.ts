import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const harness: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

test('changing the video source three times leaves one error handler for the current attachment', async () => {
  const browser = new Window({ url: 'https://preview.example.test/' });
  const { document } = browser;
  Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  const artifact = harness.transformFileSync(path.join(__dirname, 'VideoPlayer.tsx'));
  assert.ok(artifact?.code);
  const module = { exports: {} };
  const previewTypes = { PREVIEW_TYPE: { OTHER: 0, VIDEO: 1 } };
  new Function('module', 'exports', 'require', '_l', artifact.code)(
    module,
    module.exports,
    (name: string) => {
      if (name.endsWith('.less') || name === '../actions/action') return {};
      if (name === '../constant/enum') return previewTypes;
      if (name === 'react-redux') return { connect: () => (component: unknown) => component };
      return require(name);
    },
    (message: string) => message,
  );
  const { default: VideoPlayer } = module.exports as { default: import('react').ComponentType<{
    src: string;
    canDownload: boolean;
    attachment: { previewType: number };
    changeStateOfAttachment: () => void;
  }> };
  const attachments = ['A', 'B', 'C', 'D'].map(name => ({ name, previewType: previewTypes.PREVIEW_TYPE.VIDEO }));
  let changes = 0;
  const videos = [];
  try {
    for (const attachment of attachments) {
      await React.act(async () => root.render(React.createElement(VideoPlayer, {
        src: `${attachment.name}.mp4`, canDownload: true, attachment,
        changeStateOfAttachment: () => { changes++; },
      })));
      const video = container.querySelector('video');
      assert.ok(video);
      videos.push(video);
    }
    const current = videos.at(-1)!;
    for (const stale of videos.slice(0, -1)) {
      stale.dispatchEvent(new browser.Event('error'));
    }
    assert.equal(changes, 0);
    current.dispatchEvent(new browser.Event('error'));
    assert.equal(changes, 1);
    assert.deepEqual(attachments.map(item => item.previewType), [1, 1, 1, 0]);
    await React.act(async () => root.unmount());
    current.dispatchEvent(new browser.Event('error'));
    assert.equal(changes, 1);
  } finally {
    await React.act(async () => root.unmount());
    await browser.happyDOM.close();
  }
});
