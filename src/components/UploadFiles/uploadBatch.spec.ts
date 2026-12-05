import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../scripts/spec-harness.ts');
const react: typeof import('react') = require('react');
interface FileItem {
  id: string;
  name: string;
  size: number;
  status: number;
  getNative: () => { size: number };
}
interface Uploader {
  files: FileItem[];
  removeFile: (item: { id: string }) => void;
}
interface Attachment { id?: string; fileID?: string }
interface UploadProps {
  onAdd: (uploader: Uploader, files: FileItem[]) => void;
  onUploadComplete: (uploader: Uploader) => void;
  onUploaded: (uploader: Uploader, file: FileItem, response: object) => void;
}
interface Instance {
  renderQiniuUpload: () => { props: { children: { props: UploadProps } } };
  componentWillUnmount: () => void;
  state: { temporaryData: Attachment[] };
}
const code = harness.transformFileSync(path.join(__dirname, 'index.tsx'))?.code;
assert.ok(code);
const moduleLike = { exports: {} };
const quotaRequests: { resolve: (allowed: boolean) => void; reject: (error: Error) => void }[] = [];
const warnings: unknown[] = [];
const stubs: Record<string, unknown> = {
  'ming-ui': { QiniuUpload: () => null },
  'src/utils/uploader/constants': require('../../utils/uploader/constants.ts'),
  'src/components/Form/core/config': { FROM: { PUBLIC_ADD: 0, WORKFLOW: 1 } },
  'src/utils/expression': {
    getExtOfFileName: () => 'png', getNameOfFileName: (name: string) => name, fileIsPicture: () => true,
  },
  './utils': {
    formatTemporaryData: () => [], formatKcAttachmentData: () => [],
    getFilesSize: (files: FileItem[]) => files.reduce((sum, file) => sum + file.size, 0),
    isValid: () => false,
    checkAccountUploadLimit: () => new Promise<boolean>((resolve, reject) => quotaRequests.push({ resolve, reject })),
    openMdDialog: () => warnings.push('quota limit'),
    formatResponseData: (file: FileItem) => ({ fileID: file.id, originalFileName: file.name }),
  },
};
new Function('module', 'exports', 'require', 'window', 'md', '_l', 'alert', code)(
  moduleLike, moduleLike.exports,
  (id: string) => stubs[id] ?? (/^(?:src\/|worksheet\/|ming-ui|\.)/.test(id) ? {} : require(id)),
  {}, { global: { SysSettings: { fileUploadLimitSize: 1024 }, Account: { projects: [] }, FileStoreConfig: {} } },
  (text: string) => text, (message: unknown) => warnings.push(message),
);
const { default: UploadFiles } = moduleLike.exports as { default: new (props: object) => Instance };

async function testUploadBatch() {
  const trace: unknown[] = [];
  const instance = new UploadFiles({
    onDropPasting: () => {},
    onUploadComplete: (complete: boolean) => trace.push(complete),
    onTemporaryDataUpdate: (files: Attachment[]) => trace.push(files.map(file => file.fileID || file.id)),
  });
  // Apply the real component's functional state updates synchronously for the uploader event replay.
  const setState = (next: (state: Instance['state']) => Partial<Instance['state']>, callback?: () => void) => {
    const update = typeof next === 'function' ? next(instance.state) : next;
    instance.state = { ...instance.state, ...update };
    callback?.();
  };
  Reflect.set(instance, 'setState', setState);
  assert.ok(react.isValidElement(instance.renderQiniuUpload()));
  const handlers = instance.renderQiniuUpload().props.children.props;
  const removed: string[] = [];
  const uploader: Uploader = {
    files: [],
    removeFile: item => {
      removed.push(item.id);
      uploader.files = uploader.files.filter(file => file.id !== item.id);
    },
  };
  const add = (id: string) => {
    const file = { id, name: `${id}.png`, size: 10, status: 1, getNative: () => ({ size: 10 }) };
    uploader.files.push(file);
    handlers.onAdd(uploader, [file]);
    return file;
  };
  const a = add('A');
  const b = add('B');
  a.status = 5;
  handlers.onUploaded(uploader, a, {});
  quotaRequests[0]!.resolve(false);
  await Promise.resolve();
  assert.deepEqual(removed, ['A']);
  assert.deepEqual(uploader.files.map(file => file.id), ['B']);
  assert.deepEqual(instance.state.temporaryData.map(file => file.id), ['B']);
  assert.equal(trace.includes(true), false);
  assert.deepEqual(warnings, ['quota limit']);
  quotaRequests[1]!.resolve(true);
  await Promise.resolve();
  b.status = 5;
  handlers.onUploaded(uploader, b, {});
  handlers.onUploadComplete(uploader);
  assert.deepEqual(trace.slice(-2), [['B'], true]);
  add('C');
  quotaRequests[2]!.reject(new Error('offline'));
  await Promise.resolve();
  assert.deepEqual(removed, ['A', 'C']);
  assert.deepEqual(trace.slice(-2), [['B'], true]);
  add('D');
  instance.componentWillUnmount();
  const eventsBeforeUnmount = trace.length;
  quotaRequests[3]!.resolve(false);
  await Promise.resolve();
  assert.equal(trace.length, eventsBeforeUnmount);
  assert.deepEqual(removed, ['A', 'C']);
}
void testUploadBatch();
