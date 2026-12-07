import type { SpecHarness } from '../../../../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'previewHeader.tsx'), {
  plugins: ['@babel/plugin-transform-modules-commonjs', '@babel/plugin-transform-dynamic-import'],
});
assert.ok(compiled?.code);
const compiledModule = { exports: {} };
const load = new Function('require', 'module', 'exports', compiled.code);
function loadComponent<T>(stubs: Record<string, unknown>): T {
  load(
    (request: string): unknown => {
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/\.(css|less)$/.test(request)) return {};
      return require(request);
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports as T;
}

type Attachment = {
  previewAttachmentType: string;
  previewType: number;
  ext: string;
  name: string;
  viewUrl: string;
  sourceNode: Record<string, unknown>;
};
type Props = { attachment: Attachment; extra: object; attachmentContext: object };
type Header = { props: Props; handleShareNode(value: Attachment): void; componentWillUnmount(): void };
const request = () => deferred<{ default: (params: unknown) => void }>();
const requests: ReturnType<typeof request>[] = [];
const opens: unknown[] = [];
const alerts: unknown[][] = [];
const PICTURE = 1;
const { default: Header } = loadComponent<{ default: new (props: Props) => Header }>({
  'react-redux': { connect: () => (value: unknown) => value },
  'src/components/upgradeVersion': {},
  'src/utils/enum': {},
  'src/utils/project': {},
  '../../../utils': {},
  '../actions/action': {},
  '../constant/util': {},
  './CommonHeader': {},
  '../constant/enum': { PREVIEW_TYPE: { PICTURE } },
  get 'src/components/shareAttachment/shareAttachment'() {
    const pending = request();
    requests.push(pending);
    return Object.assign(pending.promise, { __esModule: true });
  },
});
Reflect.set(globalThis, '_l', (text: string) => text);
Reflect.set(globalThis, 'alert', (...args: unknown[]) => alerts.push(args));
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

async function main() {
  const kc = {
    previewAttachmentType: 'KC',
    previewType: PICTURE,
    name: 'KC',
    ext: '.jpg',
    viewUrl: 'image-kc',
    sourceNode: { id: 'kc', name: 'KC source', ext: 'jpg', size: 10 },
  };
  const common = {
    previewAttachmentType: 'COMMON',
    previewType: PICTURE,
    name: 'common',
    ext: '.jpg',
    viewUrl: 'image-common',
    sourceNode: { fileID: 'common', originalFilename: 'original.jpg', ext: '.jpg', filesize: 20 },
  };
  const qiniu = {
    previewAttachmentType: 'QINIU',
    previewType: PICTURE,
    name: 'qiniu',
    ext: '.jpg',
    viewUrl: 'image-qiniu',
    sourceNode: { path: 'cloud/path', size: 30 },
  };
  const header = new Header({
    attachment: kc,
    extra: { projectId: 'p', worksheetId: 'extra' },
    attachmentContext: { worksheetId: 'context' },
  });
  const share = { default: (params: unknown) => opens.push(params) };
  const attachmentContext = { projectId: 'p', worksheetId: 'context' };
  header.handleShareNode(kc);
  await tick();
  requests[0]!.reject(new Error('fixture-chunk-offline'));
  await tick();
  assert.equal(alerts.length, 1);
  assert.equal(opens.length, 0);
  header.handleShareNode(kc);
  await tick();
  requests[1]!.resolve(share);
  await tick();
  assert.deepEqual(opens[0], {
    attachmentType: 2,
    attachmentContext,
    id: 'kc',
    name: 'KC source',
    ext: '.jpg',
    size: 10,
    imgSrc: 'image-kc|imageView2/2/w/490',
    node: kc.sourceNode,
  });

  header.handleShareNode(kc);
  await tick();
  header.props = { ...header.props, attachment: common };
  requests[2]!.resolve(share);
  await tick();
  assert.equal(opens.length, 1);
  header.handleShareNode(common);
  await tick();
  requests[3]!.resolve(share);
  await tick();
  assert.deepEqual(opens[1], {
    attachmentType: 1,
    attachmentContext,
    id: 'common',
    name: 'original.jpg',
    ext: '.jpg',
    size: 20,
    imgSrc: 'image-common|imageView2/2/w/490',
    node: '',
  });

  header.props = { ...header.props, attachment: qiniu };
  header.handleShareNode(qiniu);
  await tick();
  requests[4]!.resolve(share);
  await tick();
  assert.deepEqual(opens[2], {
    attachmentType: 0,
    attachmentContext,
    name: 'qiniu',
    ext: '.jpg',
    size: 30,
    imgSrc: 'image-qiniu|imageView2/2/w/490',
    qiniuPath: 'cloud/path',
    node: qiniu.sourceNode,
  });
  header.handleShareNode(qiniu);
  await tick();
  header.componentWillUnmount();
  requests[5]!.resolve(share);
  await tick();
  assert.equal(opens.length, 3);
  assert.equal(alerts.length, 1);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
