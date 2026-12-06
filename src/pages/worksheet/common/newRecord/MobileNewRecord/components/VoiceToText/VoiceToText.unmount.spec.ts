const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/index.tsx`);
assert.ok(compiled?.code);

function mount() {
  const cleanups: (() => void)[] = [];
  const actions = new Map<string, () => void>();
  const submissions: string[] = [];
  let resets = 0;
  const jsx = (tag: unknown, props: { icon?: string; type?: string; onClick?: () => void }) => {
    if (tag === 'icon' && props.onClick) actions.set(props.icon || props.type!, props.onClick);
  };
  const mocks: Record<string, unknown> = {
    react: {
      memo: (component: unknown) => component,
      useRef: (current: unknown) => ({ current }),
      useEffect: (effect: () => (() => void) | undefined) => {
        const cleanup = effect();
        if (cleanup) cleanups.push(cleanup);
      },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'styled-components': { div: () => 'div' },
    'ming-ui': { Icon: 'icon' },
    'src/components/Mingo/ChatBot/components/Recorder/useRecorder': () => ({
      status: 'recording',
      recognizedText: 'recording',
      recordTime: 0,
      start() {},
      stop() {},
    }),
    '../../core/config': { COMPOSITE_INPUT_TYPE: { COMPOSITE: 'composite' } },
    '../../core/utils': { secondToMMSS: () => '00:00' },
    '../VoiceProvider': {
      useVoice: () => ({ onComplete: (text: string) => submissions.push(text), onReset: () => resets++ }),
    },
    './VoiceMeter': 'meter',
  };
  const exports = {} as { default: (props: object) => void };
  new Function('exports', 'require', '_l', compiled.code!)(exports, (id: string) => mocks[id], String);
  exports.default({ from: 'voice' });
  return {
    click: (action: string) => actions.get(action)!(),
    submissions,
    resets: () => resets,
    unmount: () => cleanups.forEach(cleanup => cleanup()),
  };
}

test('unmount cancels the completion timer without affecting a mounted recorder', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const leaving = mount();
  const staying = mount();
  leaving.click('check_circle');
  staying.click('check_circle');
  leaving.unmount();
  t.mock.timers.tick(300);
  assert.deepEqual(leaving.submissions, []);
  assert.deepEqual(staying.submissions, ['recording']);
  staying.unmount();
});

test('unmount also cancels the pending reset from the cancel action', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const recorder = mount();
  recorder.click('cancel');
  recorder.unmount();
  t.mock.timers.tick(300);
  assert.equal(recorder.resets(), 0);
});
