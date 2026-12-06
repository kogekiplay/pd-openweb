const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface File {
  id: string;
  name: string;
}
interface Uploader {
  files: File[];
  removeFile(file: { id: string }): void;
  disableBrowse(disabled: boolean): void;
}
interface Props {
  projectId: string;
  appId: string;
  files: File[];
  onChange: (files: File[]) => void;
}
interface UploadFileWrapper {
  props: Props;
  componentDidUpdate(previous: Props): void;
  componentWillUnmount?(): void;
  getMethod(): { onAdd(uploader: Uploader, files: File[]): Promise<void> };
}

const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

function fixture() {
  const requests: { scope: { projectId: string; appId: string }; response: ReturnType<typeof deferred<boolean>> }[] =
    [];
  const parentWrites: File[][] = [];
  const alerts: string[] = [];
  const pendingTimers: (() => void)[] = [];
  const deleted: string[] = [];
  const browseDisabled: boolean[] = [];
  const files = [{ id: 'file', name: 'report.txt' }];
  const moduleStub = { exports: {} as { UploadFileWrapper: new (props: Props) => UploadFileWrapper } };
  new Function('exports', 'require', 'window', '_l', 'alert', 'setTimeout', code)(
    moduleStub.exports,
    (name: string) => {
      if (name === 'src/components/UploadFiles/utils') {
        return {
          getFilesSize: () => 1,
          checkAccountUploadLimit: (_size: number, scope: (typeof requests)[number]['scope']) => {
            const response = deferred<boolean>();
            requests.push({ scope, response });
            return response.promise;
          },
        };
      }
      if (name === 'src/utils/common') return { generateRandomPassword: () => 'fixture' };
      if (
        [
          'ming-ui',
          'src/components/previewAttachments/previewAttachments',
          'src/utils/expression',
          './imageProcessor',
          './index.less',
          'src/utils/uploader/constants',
        ].includes(name)
      )
        return {};
      return require(name);
    },
    {},
    (message: string) => message,
    (message: string) => alerts.push(message),
    (callback: () => void) => pendingTimers.push(callback),
  );
  const wrapper = new moduleStub.exports.UploadFileWrapper({
    projectId: 'project-A',
    appId: 'app-A',
    files: [],
    onChange: value => parentWrites.push(value),
  });
  const uploader: Uploader = {
    files,
    removeFile: file => deleted.push(file.id),
    disableBrowse: value => browseDisabled.push(value),
  };
  return { wrapper, uploader, files, requests, parentWrites, alerts, pendingTimers, deleted, browseDisabled };
}

test('a quota denial arriving after unmount has no side effects', async () => {
  const { wrapper, uploader, files, requests, parentWrites, alerts, pendingTimers, deleted } = fixture();
  const add = wrapper.getMethod().onAdd(uploader, files);
  assert.equal(requests.length, 1);
  wrapper.componentWillUnmount?.();
  requests[0]!.response.resolve(false);
  await add;
  assert.equal(parentWrites.length, 0);
  assert.equal(alerts.length, 0);
  assert.equal(pendingTimers.length, 0);
  for (const tick of pendingTimers) tick();
  assert.equal(deleted.length, 0);
});

test('project and app changes invalidate the old quota and let the current uploader proceed', async () => {
  for (const scope of [{ projectId: 'project-B' }, { appId: 'app-B' }]) {
    const { wrapper, uploader, files, requests, parentWrites, alerts, pendingTimers, deleted, browseDisabled } =
      fixture();
    const { onAdd } = wrapper.getMethod();
    const oldAdd = onAdd(uploader, files);
    const previous = wrapper.props;
    wrapper.props = { ...previous, ...scope };
    wrapper.componentDidUpdate(previous);
    const currentAdd = onAdd(uploader, files);
    assert.equal(requests.length, 2);
    assert.equal(requests[1]!.scope.appId, wrapper.props.appId);
    assert.equal(requests[1]!.scope.projectId, wrapper.props.projectId);

    requests[0]!.response.reject(new Error('old quota failure'));
    await oldAdd;
    assert.deepEqual(browseDisabled, [true, false, true], 'the stale rejection cannot release the new lock');
    assert.equal(parentWrites.length + alerts.length + pendingTimers.length, 0);

    requests[1]!.response.resolve(false);
    await currentAdd;
    assert.deepEqual(browseDisabled, [true, false, true, false]);
    assert.deepEqual(parentWrites, [[]]);
    assert.equal(alerts.length, 1);
    assert.equal(pendingTimers.length, 1);
    pendingTimers[0]!();
    assert.deepEqual(deleted, ['file']);
  }
});
