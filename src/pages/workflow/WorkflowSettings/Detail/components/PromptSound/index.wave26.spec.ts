import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h, useState }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../../scripts/spec-harness.ts');

test('the current prompt sound handles play failure, late rejection, end and unmount', async t => {
  const browser = new Window();
  const { document } = browser;
  Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  const stubs: Record<string, unknown> = {
    'ming-ui': {
      Dropdown: () => null,
      Icon: ({ icon }: { icon: string }) => h('i', { 'data-icon': icon }),
      QiniuUpload: ({ children }: { children: ReactNode }) => children,
      Radio: () => null,
    },
    'ming-ui/antd-components': { Tooltip: ({ children }: { children: ReactNode }) => children },
    'src/components/UploadFiles/utils': {},
    'src/pages/widgetConfig/widgetSetting/components/CustomEvent/config': {
      VOICE_FILE_LIST: [
        { fileKey: 'A', fileName: 'Preset A', filePath: '/a.mp3' },
        { fileKey: 'B', fileName: 'Preset B', filePath: '/b.mp3' },
      ],
    },
    '../../../enum': { LANGUAGE_BCP47: [] },
    '../CustomTextarea': () => null,
    './audio.gif': 'playing.gif',
    '/staticfiles/images/session_new_message.mp3': '/default.mp3',
  };
  const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('require', 'exports', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    module.exports,
    (text: string) => text,
  );
  const { default: PromptSound } = module.exports as { default: ComponentType<Record<string, unknown>> };
  const defaults = { type: 1, file: '', preset: '', content: '', language: 'zh-CN', pitch: '1', speed: '1' };
  function Owner() {
    const [sound, setSound] = useState(defaults);
    return h(PromptSound, {
      formulaMap: {},
      promptSound: sound,
      updateSource: ({ promptSound }: { promptSound: typeof defaults }) => setSound(promptSound),
    });
  }
  await act(() => root.render(h(Owner)));
  const audio = host.querySelector('audio');
  assert.ok(audio);
  const attempts: ReturnType<typeof deferred<void>>[] = [];
  t.mock.method(audio, 'play', () => {
    const attempt = deferred<void>();
    attempts.push(attempt);
    return attempt.promise;
  });
  const pause = t.mock.method(audio, 'pause', () => {});
  const removeListener = t.mock.method(audio, 'removeEventListener');
  const preset = (name: string) => {
    const node = Array.from(host.querySelectorAll('span')).find(item => item.textContent === `Preset ${name}`);
    assert.ok(node);
    return node;
  };
  await act(() => preset('A').click());
  await act(async () => attempts[0]!.reject(new Error('playback denied')));
  assert.ok(preset('A').querySelector('[data-icon="volume_up"]'));
  assert.equal(preset('A').querySelector('img'), null);

  await act(() => preset('A').click());
  await act(() => preset('B').click());
  await act(async () => attempts[2]!.resolve());
  assert.ok(preset('B').querySelector('img'));
  await act(async () => attempts[1]!.reject(new Error('superseded')));
  assert.ok(preset('B').querySelector('img'));
  Object.defineProperty(audio, 'ended', { configurable: true, value: true });
  await act(() => audio.dispatchEvent(new browser.Event('ended')));
  assert.ok(preset('B').querySelector('[data-icon="volume_up"]'));

  await act(() => preset('A').click());
  removeListener.mock.resetCalls();
  await act(() => root.render(null));
  assert.equal(pause.mock.callCount(), 1);
  assert.equal(removeListener.mock.calls.filter(call => call.arguments[0] === 'ended').length, 1);
  await act(async () => attempts[3]!.reject(new Error('unmounted')));
});
