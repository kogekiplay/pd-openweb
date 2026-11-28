const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const {
  transformFileSync,
}: import('../../../scripts/spec-harness.ts').SpecHarness = require('../../../scripts/spec-harness.ts');

type Notice = {
  description: { props: { dangerouslySetInnerHTML: { __html: string } } };
  btn?: { onClick: () => void }[];
};
let handler: ((data: unknown) => void) | undefined;
const notices: Notice[] = [];
const opened: unknown[][] = [];
const present = (notice: Notice) => notices.push(notice);
const imports: Record<string, unknown> = {
  'ming-ui': { antNotification: { info: present, success: present, warning: present, error: present }, Icon: 'icon' },
  'ming-ui/functions/mdNotification': { renderBtnList: (buttons: unknown) => buttons },
  'src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ErrorDialog': () => {},
  'src/router/navigateTo': { navigateTo() {} },
  'src/utils/common': { getPathWithoutSubPath: (value: string) => value },
};
const windowStub = {
  IM: {
    socket: {
      on: (_event: string, callback: (data: unknown) => void) => {
        handler = callback;
      },
    },
  },
  location: { href: 'https://example.com/tenant/dashboard', pathname: '/tenant/dashboard' },
  open: (...args: unknown[]) => opened.push(args),
};
const moduleLike = { exports: {} };
const code = transformFileSync(path.join(__dirname, 'index.tsx'))?.code;
assert.ok(code);
new Function('module', 'exports', 'require', 'window', 'location', 'md', '$', '_l', code)(
  moduleLike,
  moduleLike.exports,
  (name: string): unknown => imports[name] ?? require(name === '../socketTypes' ? '../socketTypes.ts' : name),
  windowStub,
  windowStub.location,
  { global: { Config: { WebUrl: 'https://example.com/tenant/' } } },
  () => ({ on() {} }),
  (message: string) => message,
);
(moduleLike.exports as { default: () => void }).default();
assert.ok(handler);
const data = {
  id: 'notice-1',
  status: 2,
  title: 'Title',
  msg: '<p><strong>Workflow</strong><a href="/worksheet/demo" target="_blank">Record</a><img src="/icon.png" onerror="marker"></p>',
};
handler({ ...data, link: 'javascript:marker' });
const notice = notices[0];
assert.ok(notice);
const html = notice.description.props.dangerouslySetInnerHTML.__html;
assert.match(html, /<strong>Workflow<\/strong>/);
assert.match(html, /href="https:\/\/example\.com\/tenant\/worksheet\/demo"/);
assert.match(html, /rel="noopener noreferrer"/);
assert.doesNotMatch(html, /onerror|marker/);
assert.equal(notice.btn, undefined);

handler({
  ...data,
  link: '/tenant/dashboard',
  msg: '<p class="ql-align-center">Workflow</p><figure class="table"><table><tbody><tr><td>Cell</td></tr></tbody></table></figure>',
});
assert.ok(notices[1]?.btn?.[0]);
assert.match(notices[1].description.props.dangerouslySetInnerHTML.__html, /class="workflow-ql-align-center"/);
assert.match(notices[1].description.props.dangerouslySetInnerHTML.__html, /<td>Cell<\/td>/);
notices[1].btn[0].onClick();
assert.deepEqual(opened, [['https://example.com/tenant/dashboard', '_blank', 'noopener,noreferrer']]);
