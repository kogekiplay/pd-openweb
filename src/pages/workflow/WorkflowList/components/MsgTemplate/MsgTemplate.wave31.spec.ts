import type { ComponentType } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

function load<T = ComponentType<Record<string, unknown>>>(
  file: string,
  stubs: Record<string, unknown>,
  globals: Record<string, unknown> = {},
) {
  const filename = resolve(__dirname, file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const fixture = { exports: { default: undefined } };
  const localRequire = createRequire(filename);
  const overrides = {
    _l: (text: string, value: unknown) => text.replace('%0', String(value)),
    alert: () => {},
    ...globals,
  };
  new Function('module', 'exports', 'require', ...Object.keys(overrides), code)(
    fixture,
    fixture.exports,
    (name: string) => (Object.hasOwn(stubs, name) ? stubs[name] : /\.(less|css)$/.test(name) ? {} : localRequire(name)),
    ...Object.values(overrides),
  );
  return fixture.exports.default as T;
}

function mount(t: TestContext) {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.appendChild(host);
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    location: browser.location,
    HTMLElement: browser.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

for (const deletionFirst of [false, true]) {
  test(`delete and pagination preserve the latest list (delete first: ${deletionFirst})`, async t => {
    const { root, host } = mount(t);
    const pageRequests: Array<ReturnType<typeof deferred<ReturnType<typeof template>[]>>> = [];
    const deleteRequests: Array<{ ids: string[] } & ReturnType<typeof deferred<boolean>>> = [];
    const template = (id: string) => ({ id, messageContent: id, companySignature: 'company', status: 1 });
    const Dialog = Object.assign(
      ({ children, title }: { children: import('react').ReactNode; title: import('react').ReactNode }) =>
        h('div', null, title, children),
      { confirm: ({ onOk }: { onOk(): void }) => onOk() },
    );
    const MsgTemplate = load('index.tsx', {
      'ming-ui': {
        Dialog,
        Icon: () => null,
        Checkbox: ({ onClick, checked }: { onClick(checked: boolean): void; checked: boolean }) =>
          h('button', { className: 'select-template', onClick: () => onClick(checked) }),
        ScrollView: ({ onScrollEnd, children }: { onScrollEnd(): void; children: import('react').ReactNode }) =>
          h('div', null, h('button', { id: 'paginate', onClick: onScrollEnd }), children),
      },
      '../../components/Empty': () => null,
    });
    const api = () => {
      const request = deferred<ReturnType<typeof template>[]>();
      pageRequests.push(request);
      return request.promise;
    };
    const deleteSMSTemplate = ({ messageTemplateIds: ids }: { messageTemplateIds: string[] }) => {
      const request = deferred<boolean>();
      deleteRequests.push({ ids, ...request });
      return request.promise;
    };
    await act(async () => root.render(h(MsgTemplate, { companyId: 'company', api, deleteSMSTemplate })));
    await act(async () => pageRequests[0]!.resolve(Array.from({ length: 20 }, (_, i) => template(`row-${i}`))));
    const click = (selector: string) =>
      act(async () => {
        const button = host.querySelector<import('happy-dom').HTMLElement>(selector);
        assert.ok(button, selector);
        button.click();
      });
    const deleteFirstRow = async () => {
      await click('.select-template');
      await click('.del');
    };
    await deleteFirstRow();
    await deleteFirstRow();
    assert.deepEqual(
      deleteRequests.map(request => request.ids),
      [['row-0'], ['row-0']],
    );
    await click('#paginate');
    const finishPage = () =>
      act(async () => pageRequests[1]!.resolve([...(deletionFirst ? [template('row-0')] : []), template('page-two')]));
    const finishDelete = () => act(async () => deleteRequests[0]!.resolve(true));
    if (deletionFirst) {
      await finishDelete();
      await finishPage();
    } else {
      await finishPage();
      await finishDelete();
    }
    assert.equal(host.querySelectorAll('.templates').length, 20);
    assert.match(host.textContent ?? '', /page-two/);
    assert.doesNotMatch(host.textContent ?? '', /row-0/);
    await click('.header .msgTemplateCreateTime');
    await click('.header .msgTemplateCreateTime');
    await act(async () => pageRequests[3]!.resolve([template('new-sort'), template('row-0')]));
    await act(async () => pageRequests[2]!.resolve([template('old-sort')]));
    await act(async () => deleteRequests[1]!.resolve(true));
    assert.equal(host.querySelectorAll('.templates').length, 1);
    assert.match(host.textContent ?? '', /new-sort/);
    assert.doesNotMatch(host.textContent ?? '', /old-sort|page-two|row-0/);
  });
}
