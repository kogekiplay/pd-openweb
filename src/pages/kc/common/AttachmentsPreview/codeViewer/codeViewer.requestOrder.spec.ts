const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/codeViewer.tsx`);
assert.ok(compiled?.code);

type Callback = (error: Error | null, value?: string) => void;

function mount() {
  const requests: { src: string; type: number; respond: Callback }[] = [];
  const state: unknown[] = [];
  const errors: unknown[] = [];
  let stateIndex = 0;
  let effectIndex = 0;
  const effects: { deps: unknown[]; cleanup: (() => void) | undefined }[] = [];
  const render = (type: number) => (src: string, respond: Callback) => requests.push({ src, type, respond });
  const mocks: Record<string, unknown> = {
    react: {
      useRef: (current: unknown) => ({ current }),
      useState: (initial: unknown) => {
        const index = stateIndex++;
        if (!(index in state)) state[index] = initial;
        return [
          state[index],
          (value: unknown) => {
            state[index] = value;
          },
        ];
      },
      useEffect: (effect: () => (() => void) | undefined, deps: unknown[]) => {
        const index = effectIndex++;
        const last = effects[index];
        if (last && deps.every((value, i) => Object.is(value, last.deps[i]))) return;
        last?.cleanup?.();
        effects[index] = { deps, cleanup: effect() };
      },
    },
    'styled-components': { div: () => 'div' },
    'ming-ui/components/LoadDiv': 'loading',
    '../constant/enum': { PREVIEW_TYPE: { CODE: 1, MARKDOWN: 2, TXT: 3 } },
    './core': { renderCode: render(1), renderMarkdown: render(2), renderTxt: render(3) },
    './TextPreview': 'preview',
    './codeViewer.less': {},
  };
  const onError = (error: unknown) => errors.push(error);
  const exports = {} as { default: (props: { src: string; type: number; onError: typeof onError }) => unknown };
  new Function('exports', 'require', compiled.code!)(exports, (id: string) => mocks[id] || require(id));
  return {
    render: (src: string, type: number) => {
      stateIndex = effectIndex = 0;
      return exports.default({ src, type, onError });
    },
    unmount: () => effects.forEach(effect => effect.cleanup?.()),
    requests,
    content: () => state[1],
    errors,
  };
}

test('a late response cannot replace the newer attachment content', () => {
  const viewer = mount();
  viewer.render('old', 1);
  viewer.render('new', 1);
  viewer.requests[1]!.respond(null, 'new');
  viewer.requests[0]!.respond(null, 'old');
  assert.equal(viewer.content(), 'new');
});

test('changing preview type reloads the same source and unmount suppresses late errors', () => {
  const viewer = mount();
  viewer.render('same', 1);
  viewer.render('same', 3);
  assert.deepEqual(
    viewer.requests.map(({ src, type }) => [src, type]),
    [
      ['same', 1],
      ['same', 3],
    ],
  );
  viewer.requests[0]!.respond(new Error('stale type failed'));
  viewer.unmount();
  viewer.requests[1]!.respond(new Error('unmounted request failed'));
  assert.deepEqual(viewer.errors, []);
});
