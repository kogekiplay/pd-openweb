const assert = require('assert');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const filterXSS = require('xss');
const { transformFileSync } = require('../../../../../../../scripts/spec-harness.ts');

function requireEsm(file, stubs = {}) {
  // exports 上挂的是被测模块的导出，形状由被测代码决定；不标类型
  // 的话推成 {}，下游每读一个导出都是一条 TS2339。
  const module: { exports: Record<string, any> } = { exports: {} };
  const { code } = transformFileSync(path.join(__dirname, file), {
    babelrc: false,
    presets: ['@babel/preset-react'],
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });

  function localRequire(request) {
    return Object.prototype.hasOwnProperty.call(stubs, request) ? stubs[request] : require(request);
  }

  new Function('module', 'exports', 'require', code)(module, module.exports, localRequire);
  return module.exports;
}

global._l = (text, ...args) => text.replace(/%(\d+)/g, (_, index) => args[index]);
global.md = { global: { Account: { accountId: 'current-user' } } };

const EmptyComponent = props => React.createElement('span', null, props.children);
const StepItem = requireEsm('./index.jsx', {
  'ming-ui': {
    Icon: EmptyComponent,
    UserHead: EmptyComponent,
  },
  'ming-ui/antd-components': {
    Tooltip: EmptyComponent,
  },
  'src/components/previewAttachments/previewAttachments': () => {},
  'src/pages/worksheet/components/WorksheetRecordLog/WorksheetRecordLogDialog': EmptyComponent,
  'src/utils/app': {
    getTranslateInfo: () => ({}),
  },
  'src/utils/common': {
    browserIsMobile: () => false,
    getIconNameByExt: value => value,
  },
  'src/utils/expression': {
    fileIsPicture: () => false,
  },
  'src/utils/project': {
    dateConvertToUserZone: value => value,
  },
  './index.less': {},
}).default;

const createStepItem = btnMap =>
  new StepItem({
    appId: 'app-1',
    currentWork: {},
    status: 1,
    data: {
      workId: 'work-1',
      parentId: 'parent-1',
      flowNode: {
        id: 'node-1',
        type: 4,
        btnMap,
      },
    },
  });

const createWorkItem = action => ({
  type: 4,
  workItemAccount: {
    accountId: 'approver-1',
    fullName: '审批人',
  },
  operationTime: '2026-07-30 12:00:00',
  workItemLog: {
    action,
    actionTargetName: '加签人',
  },
});

const addApproveMarkup = ReactDOMServer.renderToStaticMarkup(
  createStepItem({ 17: '退回' }).renderDetail(createWorkItem(17)),
);

assert.match(addApproveMarkup, />同意并加签加签人</);
assert.doesNotMatch(addApproveMarkup, />退回加签人</);

const approveMarkup = ReactDOMServer.renderToStaticMarkup(
  createStepItem({ 4: '批准' }).renderDetail(createWorkItem(4)),
);

assert.match(approveMarkup, />批准</);

const Linkify = requireEsm('../../../../../../ming-ui/components/Linkify.tsx').default;
function legacyGenerateLink(opinion: string | null | undefined): string {
  let value = opinion || '';
  const links = value.match(/<a.*?<\/a>/g) || [];
  links.forEach((link, index) => {
    value = value.replace(link, `$${index}$`);
  });
  value = ReactDOMServer.renderToString(React.createElement(Linkify, { properties: { target: '_blank' } }, value));
  (value.match(/\$[^ \r\n]+?\$/g) || []).forEach((token, index) => {
    value = value.replace(token, links[index]);
  });
  return value;
}

const stepItem = createStepItem({});
const special = `<>&"' https://example.com/a?x=1&y=2`;
const savedLink = '<a href="https://example.com/card" target="_blank">已有链接 &amp; 文案</a>';
const invalidMarkup = '<a href="javascript:alert(1)" onclick="alert(1)">原有链接</a> <img src=x onerror=alert(1)>';
for (const opinion of [
  undefined,
  null,
  '',
  special,
  `${savedLink} ${special} ${savedLink}`,
  'www.example.com, http://u:p@example.com/a 和 hi@example.com',
  'http://127.0.0.1 weixin://example.com/pay alipays://example.com/pay',
  'javascript:alert(1) <b>文本</b>',
  invalidMarkup,
  '$legacy$ https://example.com/$sample$',
  `${'字'.repeat(1000 - ' https://example.com'.length)} https://example.com`,
  `${'字'.repeat(1001 - ' https://example.com'.length)} https://example.com`,
]) {
  assert.equal(stepItem.generateLink(opinion), legacyGenerateLink(opinion));
}

assert.equal(
  stepItem.generateLink(special),
  '&lt;&gt;&amp;&quot;&#x27; <a target="_blank" href="https://example.com/a?x=1&amp;y=2">' +
    'https://example.com/a?x=1&amp;y=2</a>',
);
assert.equal(stepItem.generateLink(savedLink), savedLink);
const filtered = filterXSS(stepItem.generateLink(invalidMarkup));
assert.equal(filtered, '<a href>原有链接</a> &lt;img src=x onerror=alert(1)&gt;');

console.log('ExecDialog StepItem operation log and opinion link tests passed');
