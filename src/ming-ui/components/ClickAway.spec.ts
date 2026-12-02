const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { after, test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');

process.env['NODE_ENV'] = 'development';
const { act, createElement, createRef }: typeof import('react') = require('react');

const browser = new Window();
const { document } = browser;
Object.assign(globalThis, { window: browser, document, Node: browser.Node, IS_REACT_ACT_ENVIRONMENT: true });
require('../../../scripts/spec-harness.ts');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const {
  default: ClickAway,
  getClickAwayExceptions,
}: {
  default: import('react').ComponentType<Record<string, unknown>>;
  getClickAwayExceptions: (values: readonly unknown[]) => unknown[];
} = require('./ClickAway.tsx');

after(async () => browser.happyDOM.close());

test('ClickAway checks live DOM, refs, selectors, collections and filters without jQuery', async t => {
  const { body } = document;
  body.innerHTML = `
    <div id="mount"></div>
    <div id="element-exception"><button></button></div>
    <div id="ref-exception"><button></button></div>
    <div class="selector-exception"><button></button></div>
    <div id="collection-exception"><button></button></div>
    <button id="blocked"></button><button id="outside"></button>
  `;
  type Element = import('happy-dom').HTMLElement;
  const select = (selector: string) => {
    const node = document.querySelector<Element>(selector);
    assert.ok(node, selector);
    return node;
  };
  const mouseDown = (node: Element) => node.dispatchEvent(new browser.MouseEvent('mousedown', { bubbles: true }));
  const mount = select('#mount');
  const root = createRoot(mount);
  const callback = t.mock.fn<(node: unknown) => void>();
  const filter = t.mock.fn((node: Element) => node.id === 'blocked');
  const ref = createRef<Element>();
  ref.current = select('#ref-exception');
  const jqueryLike = { toArray: () => [select('#collection-exception'), 'not a node'] };
  const wrapped = { current: { nativeElement: ref } };
  const exceptions = [select('#element-exception'), wrapped, '.selector-exception', jqueryLike];
  assert.equal(Reflect.get(browser, 'jQuery'), undefined);
  assert.deepEqual(getClickAwayExceptions(exceptions), [
    select('#element-exception'),
    ref.current,
    select('.selector-exception'),
    select('#collection-exception'),
  ]);

  try {
    await act(() =>
      root.render(
        createElement(
          ClickAway,
          {
            onClickAway: callback,
            onClickAwayExceptions: exceptions,
            specialFilter: filter,
          },
          createElement('button', { id: 'inside' }),
        ),
      ),
    );

    mouseDown(select('#inside'));
    mouseDown(select('#element-exception button'));
    mouseDown(select('#ref-exception button'));
    mouseDown(select('.selector-exception button'));
    mouseDown(select('#collection-exception button'));
    mouseDown(select('#blocked'));
    assert.equal(callback.mock.callCount(), 0);
    assert.equal(filter.mock.callCount(), 1);
    mouseDown(select('#outside'));
    assert.deepEqual(callback.mock.calls[0]?.arguments, [select('#outside')]);

    const lateException = document.createElement('button');
    lateException.className = 'selector-exception';
    body.appendChild(lateException);
    mouseDown(lateException);
    assert.equal(callback.mock.callCount(), 1);
  } finally {
    await act(() => root.unmount());
  }
  mouseDown(select('#outside'));
  assert.equal(callback.mock.callCount(), 1);
});

test('ClickAway falls back to jQuery only when native selector parsing raises SyntaxError', t => {
  const selected = document.createElement('div');
  const existing = document.createElement('div');
  existing.className = 'native-exception';
  document.body.appendChild(existing);
  const nativeQuery = document.querySelectorAll.bind(document);
  t.mock.method(document, 'querySelectorAll', (selector: string) => {
    if (selector === ':visible') throw new browser.DOMException('Invalid selector', 'SyntaxError');
    if (selector === ':other') throw new TypeError('unexpected error');
    return nativeQuery(selector);
  });
  assert.deepEqual(getClickAwayExceptions([':visible']), []);
  const jquery = t.mock.fn((_selector: string) => ({ toArray: () => [selected] }));
  Reflect.set(browser, 'jQuery', jquery);
  try {
    assert.deepEqual(getClickAwayExceptions(['.native-exception', ':visible']), [existing, selected]);
    assert.deepEqual(
      jquery.mock.calls.map(call => call.arguments),
      [[':visible']],
    );
    assert.throws(() => getClickAwayExceptions([':other']), TypeError);
    assert.equal(jquery.mock.callCount(), 1);
  } finally {
    Reflect.deleteProperty(browser, 'jQuery');
  }
});
