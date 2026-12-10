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

test('role department path merges concurrent members, deduplicates hovers and invalidates after an edit', async t => {
  const { root, host, browser } = mount(t);
  const pathCalls: Array<{ ids: string[] } & ReturnType<typeof deferred<{ name: string }[]>>> = [];
  let submit: ((unused: unknown, selected: { departmentId: string }[]) => void) | undefined;
  const edits: unknown[] = [];
  let reloads = 0;

  const RoleUserList = load('RoleUserList.tsx', {
    'ming-ui': { Checkbox: () => null, Icon: () => null, UserHead: () => null },
    'ming-ui/antd-components': {
      Tooltip: ({ children, title }: { children: import('react').ReactNode; title: import('react').ReactNode }) => {
        const { useState }: typeof import('react') = require('react');
        const [open, setOpen] = useState(false);
        return h(
          'span',
          { onMouseEnter: () => setOpen(true) },
          children,
          open && h('span', { role: 'tooltip' }, title),
        );
      },
    },
    'ming-ui/functions': {
      dialogSelectDept: ({ selectFn }: { selectFn: typeof submit }) => {
        submit = selectFn;
      },
    },
    'src/api/department': {
      getDepartmentFullNameByIds({ departmentIds }: { departmentIds: string[] }) {
        const request = deferred<{ name: string }[]>();
        pathCalls.push({ ids: departmentIds, ...request });
        return request.promise;
      },
    },
    'src/api/organize': {
      setOrgRoleChargeDepartment(args: unknown) {
        edits.push(args);
        return Promise.resolve(true);
      },
    },
    './EmptyStatus': () => null,
    'src/utils/common': { pathCompletion: (path: string) => path },
  });
  const member = (accountId: string, ids: string[]) => ({
    accountId,
    fullname: accountId,
    departments: [],
    orgRoleChargeDepartments: ids.map(departmentId => ({ departmentId, departmentName: departmentId })),
  });
  const render = (ids = ['a']) =>
    act(async () =>
      root.render(
        h(RoleUserList, {
          userList: [member('A', ids), member('B', ['b'])],
          projectId: 'project',
          roleId: 'role',
          updateUerList: () => reloads++,
        }),
      ),
    );
  await render();
  const row = (index: number) => host.querySelectorAll('tbody tr')[index]!;
  const hover = async (index: number) =>
    act(async () => {
      const target = row(index).querySelector('.departmentValue')!;
      target.dispatchEvent(new browser.MouseEvent('mouseout', { bubbles: true }));
      target.dispatchEvent(new browser.MouseEvent('mouseover', { bubbles: true }));
    });
  await hover(0);
  await hover(0);
  await hover(1);
  assert.deepEqual(
    pathCalls.map(call => call.ids),
    [['a'], ['b']],
  );
  await act(async () => pathCalls[1]!.resolve([{ name: 'Organization / B' }]));
  await act(async () => pathCalls[0]!.resolve([{ name: 'Organization / A' }]));
  assert.equal(row(0).querySelector('[role="tooltip"]')?.textContent, 'Organization / A');
  assert.equal(row(1).querySelector('[role="tooltip"]')?.textContent, 'Organization / B');

  await act(async () => row(0).querySelector<import('happy-dom').HTMLElement>('.settingButton')!.click());
  assert.ok(submit);
  await act(async () => submit!(null, [{ departmentId: 'new-a' }]));
  assert.equal(edits.length, 1);
  assert.equal(reloads, 1);
  assert.equal(row(0).querySelector('[role="tooltip"]')?.textContent, '');
  await render(['new-a']);
  await hover(0);
  await hover(1);
  assert.deepEqual(
    pathCalls.map(call => call.ids),
    [['a'], ['b'], ['new-a']],
  );
  await act(async () => pathCalls[2]!.resolve([{ name: 'Organization / New A' }]));
  assert.equal(row(0).querySelector('[role="tooltip"]')?.textContent, 'Organization / New A');
  assert.equal(row(1).querySelector('[role="tooltip"]')?.textContent, 'Organization / B');
});
