import type { Deferred } from '../../../../../../scripts/spec-fixtures/deferred';

// React.act is available in the development build, including when invoked by release.
process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../../../scripts/spec-fixtures/deferred.ts');

test('backup renames serialize per file, rebase the old name, and preserve other rows', async () => {
  const browser = new Window();
  const globals = { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true };
  Object.assign(globalThis, globals);
  const target = browser.document.createElement('div');
  browser.document.body.append(target);
  const root = createRoot(target as unknown as HTMLElement);
  type File = { id: string; backupFileName: string };
  type Props = { appId: string; projectId: string; actCurrentFileInfo: File; updateFileList(file: File): void };
  type InputProps = { value: string; onChange(event: { target: { value: string } }): void; onBlur(): void };
  const input = new Map<string, InputProps>();
  const requests: { args: Record<string, unknown>; result: Deferred<boolean> }[] = [];
  const notifications: string[] = [];
  const compiled = transformFileSync(path.join(__dirname, 'EditInput.tsx'));
  assert.ok(compiled?.code);
  const module = { exports: {} };
  const modules: Record<string, unknown> = {
    antd: {
      Input: (props: InputProps) => {
        input.set(props.value, props);
        return React.createElement('input', { readOnly: true, value: props.value });
      },
    },
    'ming-ui': { Icon: () => null },
    'src/api/appManagement': {
      renameBackupFileName(args: Record<string, unknown>) {
        const result = deferred<boolean>();
        requests.push({ args, result });
        return result.promise;
      },
    },
  };
  new Function('module', 'exports', 'require', '$', '_l', 'alert', 'setTimeout', compiled.code)(
    module,
    module.exports,
    (name: string) => modules[name] ?? require(name),
    () => ({ focus() {}, addClass() {}, removeClass() {} }),
    (value: string) => value,
    (value: string) => notifications.push(value),
    () => {},
  );
  const { default: EditInput } = module.exports as { default: import('react').ComponentType<Props> };
  let rendered: File[] = [];
  const FileList = () => {
    const [files, setFiles] = React.useState([
      { id: 'A', backupFileName: 'a0' },
      { id: 'B', backupFileName: 'b0' },
    ]);
    rendered = files;
    return React.createElement(
      'div',
      null,
      files.map(file =>
        React.createElement(EditInput, {
          key: file.id,
          appId: 'app',
          projectId: 'project',
          actCurrentFileInfo: file,
          updateFileList: replacement =>
            setFiles(files.map(existing => (existing.id === replacement.id ? replacement : existing))),
        }),
      ),
    );
  };
  const edit = async (index: number, previous: string, next: string) => {
    const icon = target.querySelectorAll('.editIcon')[index];
    assert.ok(icon);
    await React.act(async () => {
      icon.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    await React.act(async () => input.get(previous)?.onChange({ target: { value: next } }));
    const updated = input.get(next);
    assert.ok(updated);
    await React.act(async () => updated.onBlur());
  };
  try {
    await React.act(async () => root.render(React.createElement(FileList)));
    await edit(0, 'a0', 'a1');
    await edit(0, 'a1', 'a2');
    await edit(1, 'b0', 'b1');
    assert.deepEqual(
      requests.map(request => request.args['fileName']),
      ['a1', 'b1'],
    );
    await React.act(async () => {
      requests[1]?.result.resolve(true);
      requests[0]?.result.resolve(true);
    });
    assert.equal(requests[2]?.args['fileOldName'], 'a1');
    await React.act(async () => requests[2]?.result.resolve(false));
    assert.deepEqual(
      rendered.map(file => file.backupFileName),
      ['a1', 'b1'],
    );
    await edit(0, 'a1', 'a3');
    await React.act(async () => requests[3]?.result.reject(new Error('offline')));
    assert.equal(target.querySelector('.backupFileName')?.textContent, 'a1');
    await edit(0, 'a1', 'a4');
    await React.act(async () => requests[4]?.result.resolve(true));
    assert.deepEqual(
      rendered.map(file => file.backupFileName),
      ['a4', 'b1'],
    );
    assert.equal(notifications.filter(value => value === '修改失败').length, 2);
  } finally {
    await React.act(async () => root.unmount());
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
    await browser.happyDOM.close();
  }
});
