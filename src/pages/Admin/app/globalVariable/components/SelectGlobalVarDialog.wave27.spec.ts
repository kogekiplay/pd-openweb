import type { ComponentType, ReactNode } from 'react';
import type { HTMLButtonElement } from 'happy-dom';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Variable = { name: string; controlType: number; allowEdit: number };
type Source = { sourceId: string; sourceType: number };
type Response = { resultCode: number; variables: Variable[] };
type Props = { appId: string; projectId: string; onOk(value: Variable): void; onClose(): void };

test('switching sources clears the selection and only accepts variables from the current source', async t => {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  const requests: Array<Source & ReturnType<typeof deferred<Response>>> = [];
  const confirmed: string[] = [];
  const stubs: Record<string, unknown> = {
    'styled-components': (tag: ComponentType) => () => tag,
    'ming-ui': {
      Dialog: ({ children, okDisabled, onOk }: { children: ReactNode; okDisabled: boolean; onOk(): void }) =>
        h('section', null, children, h('button', { id: 'confirm', disabled: okDisabled, onClick: onOk }, '确定')),
    },
    'ming-ui/components/FunctionWrap': (component: ComponentType<Props>, props: Props) => h(component, props),
    'src/api/variable': {
      gets: (source: Source) => {
        const request = deferred<Response>();
        requests.push({ ...source, ...request });
        return request.promise;
      },
    },
    'src/pages/AppHomepage/AppCenter/components/SearchInput': () => null,
    './GlobalVarTable': ({
      data,
      onSelect,
      loading,
    }: {
      data: Variable[];
      onSelect(value: Variable): void;
      loading: boolean;
    }) =>
      h(
        'div',
        { 'data-loading': String(loading) },
        data.map(value =>
          h('button', { className: 'variable', key: value.name, onClick: () => onSelect(value) }, value.name),
        ),
      ),
  };
  const code = transformFileSync(`${__dirname}/SelectGlobalVarDialog.tsx`)?.code;
  assert.ok(code);
  const exportsObject = {};
  new Function('require', 'exports', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    exportsObject,
    (text: string) => text,
  );
  const { default: SelectVariable } = exportsObject as { default: ComponentType<Props> };
  const render = (appId: string) =>
    act(() =>
      root.render(
        h(SelectVariable, {
          appId,
          projectId: 'project',
          onOk: value => confirmed.push(value.name),
          onClose: () => {},
        }),
      ),
    );
  const respond = (index: number, name: string) =>
    act(async () => {
      const request = requests[index];
      assert.ok(request);
      request.resolve({ resultCode: 1, variables: [{ name, controlType: 2, allowEdit: 1 }] });
    });
  const selectTab = (label: string) =>
    act(() => {
      const tab = [...host.querySelectorAll('.tabItem')].find(item => item.textContent === label);
      assert.ok(tab);
      tab.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
  const row = () => host.querySelector<HTMLButtonElement>('button.variable');
  const confirm = () => host.querySelector<HTMLButtonElement>('button#confirm');

  await render('initial-app');
  await respond(0, 'InitialAppVar');
  await act(() => row()?.click());
  assert.equal(confirm()?.disabled, false);

  await render('app');
  assert.equal(confirm()?.disabled, true);
  await selectTab('组织');
  assert.deepEqual(
    requests.slice(1).map(({ sourceId, sourceType }) => [sourceId, sourceType]),
    [
      ['app', 1],
      ['app', 11],
    ],
  );
  await respond(2, 'OrgVar');
  await respond(1, 'AppVar');
  assert.equal(host.querySelector('.tabItem.active')?.textContent, '组织');
  assert.equal(host.querySelector('[data-loading]')?.getAttribute('data-loading'), 'false');
  assert.equal(row()?.textContent, 'OrgVar');
  assert.equal(confirm()?.disabled, true);

  await act(() => row()?.click());
  await act(() => confirm()?.click());
  assert.deepEqual(confirmed, ['OrgVar']);

  await selectTab('应用');
  assert.equal(confirm()?.disabled, true);
  assert.equal(host.querySelector('[data-loading]')?.getAttribute('data-loading'), 'true');
});
