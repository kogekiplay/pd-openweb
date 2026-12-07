/**
 * `src/pages/chat/utils/group.ts` 的行为规格（持续目标·群成员/讨论组创建辅助切片）。
 *
 * 【为什么这样测】这三个函数把「邀请弹层 → 实际加人/建群/建讨论组」串起来：
 * - `showInviteBox`：把 sourceId/fromType/projectId/filterList 组装进 `dialogSelectUser` 的
 *   `SelectUserSettings`，**未显式传 filterList 时默认过滤当前登录账号**；选择回调仅当
 *   `options.callback` 是函数时转发。
 * - `addGroupMembers`：群聊 → `ajax.addMembers({groupId, accountIds})` 并 `existAccountHint`；
 *   单聊 → `ajax.createGroup({groupname:'', accountIds})`；两者都按「排除自己」的**原判断**过滤。
 * - `createDiscussion`：无 accountid 且只选了自己 → 直接 `cb(accounts,false)` 且**不发请求**；
 *   否则过滤后补 accountid，发 `ajax.createDiscussion`，成功 `cb(data,true)`。
 * 本 spec 执行真实旧版和当前模块，宿主、选人器和网络使用记录桩。
 *
 * 【自包含】按 `tsconfig.tools.json` 口径：不静态 import 产品模块，由 harness 读源码并编译。
 */
import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

const TARGET = 'src/pages/chat/utils/group.ts';

interface SelectedUser {
  accountId?: string;
  fullname?: string;
  avatar?: string;
  job?: string;
  department?: string;
  egroup?: string;
}

interface Script {
  showInviteBox: (options: Record<string, unknown>) => Promise<void> | void;
  addGroupMembers: (session: { id?: string; type?: number; projectId?: string }) => void;
  createDiscussion: (accountid?: string, cb?: (accounts: SelectedUser[], isCreated: boolean) => void) => void;
  parseDefaultGroupAvatarTone: (
    avatarUrl: string | null | undefined,
    seedKey?: string | null | undefined,
  ) => 0 | 1 | 2 | 3 | null;
}

function compile(source: string) {
  const result = harness.transformSync(`${source}\nexport { showInviteBox };`, {
    filename: TARGET,
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(result?.code);
  return new Function('exports', 'require', 'md', '_l', 'alert', result.code);
}

const current = compile(harness.readSource(TARGET));
const legacy = compile(
  require('node:child_process').execFileSync('git', ['show', `6c27977cd6:${TARGET}`], { encoding: 'utf8' }),
);

const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0));

function make(run = current, pickerFailures = 0) {
  const script = {} as Script;
  const dialogCalls: Record<string, unknown>[] = [];
  const ajaxCalls: { name: string; param: Record<string, unknown> }[] = [];
  const hints: unknown[] = [];
  const alerts: unknown[][] = [];
  const imports: string[] = [];
  const record = (name: string) => (param: Record<string, unknown>) => {
    ajaxCalls.push({ name, param });
    return Promise.resolve({ created: true });
  };
  const dialogSelectUser = (param: Record<string, unknown>) => dialogCalls.push(param);
  run(
    script,
    (name: string) => {
      switch (name) {
        case 'ming-ui/functions':
          return { dialogSelectUser };
        case 'ming-ui/functions/dialogSelectUser':
          imports.push(name);
          if (pickerFailures-- > 0) throw new Error('fixture chunk load failed');
          return { __esModule: true, default: dialogSelectUser };
        case './ajax':
          return {
            addMembers: record('addMembers'),
            createGroup: record('createGroup'),
            createDiscussion: record('createDiscussion'),
          };
        case './constant':
          return { SESSIONTYPE_GROUP: 1, SESSIONTYPE_USER: 2 };
        case 'src/utils/inviteCommon':
          return { existAccountHint: (data: unknown) => hints.push(data) };
        default:
          throw new Error(`未预期的依赖：${name}`);
      }
    },
    { global: { Account: { accountId: 'me' } } },
    (message: string) => message,
    (...args: unknown[]) => alerts.push(args),
  );
  return { script, dialogCalls, ajaxCalls, hints, alerts, imports };
}

const checks: { name: string; run: () => Promise<void> | void }[] = [];
function check(name: string, run: () => Promise<void> | void): void {
  checks.push({ name, run });
}

check('showInviteBox：默认过滤当前账号；显式 filterList 优先；回调仅在传入函数时转发', async () => {
  const h = make();
  const received: unknown[] = [];
  await h.script.showInviteBox({
    sourceId: 's1',
    fromType: 1,
    projectId: 'p1',
    callback: (d: unknown) => received.push(d),
  });
  assert.equal(h.dialogCalls.length, 1);
  const param = h.dialogCalls[0] as {
    sourceId: string;
    fromType: number;
    isChat: boolean;
    SelectUserSettings: { projectId: string; filterAccountIds: string[]; callback: (data: unknown[]) => void };
  };
  assert.equal(param.sourceId, 's1');
  assert.equal(param.fromType, 1);
  assert.equal(param.isChat, true);
  assert.equal(param.SelectUserSettings.projectId, 'p1');
  assert.deepEqual(param.SelectUserSettings.filterAccountIds, ['me'], '默认过滤当前登录账号');
  param.SelectUserSettings.callback([{ accountId: 'u1' }]);
  assert.deepEqual(received, [[{ accountId: 'u1' }]], '转发选择结果');
});

check('showInviteBox：显式 filterList 覆盖默认值；无 callback 时静默', async () => {
  const h = make();
  await h.script.showInviteBox({ sourceId: 's2', fromType: 0, filterList: ['a', 'b'] });
  const param = h.dialogCalls[0] as {
    SelectUserSettings: { filterAccountIds: string[]; callback: (d: unknown[]) => void };
  };
  assert.deepEqual(param.SelectUserSettings.filterAccountIds, ['a', 'b']);
  param.SelectUserSettings.callback([{ accountId: 'x' }]);
});

check('addGroupMembers（群聊）：邀请结果过滤后 addMembers，并 existAccountHint(回执)', async () => {
  const h = make();
  h.script.addGroupMembers({ id: 'g1', type: 1, projectId: 'p1' });
  await flush();
  const settings = (
    h.dialogCalls[0] as {
      SelectUserSettings: { callback: (users: SelectedUser[]) => void };
    }
  ).SelectUserSettings;
  settings.callback([
    { accountId: 'u1', fullname: '甲' },
    { accountId: 'u2', fullname: '乙' },
  ]);
  await flush();
  assert.deepEqual(h.ajaxCalls, [{ name: 'addMembers', param: { groupId: 'g1', accountIds: ['u1', 'u2'] } }]);
  assert.equal(h.hints.length, 1, '合并回执交 existAccountHint');
  assert.deepEqual(h.hints[0], { created: true });
});

check('addGroupMembers（单聊）：走 createGroup（空群名）', async () => {
  const h = make();
  h.script.addGroupMembers({ id: 's1', type: 2, projectId: 'p1' });
  await flush();
  const settings = (
    h.dialogCalls[0] as {
      SelectUserSettings: { callback: (users: SelectedUser[]) => void };
    }
  ).SelectUserSettings;
  settings.callback([{ accountId: 'u1' }]);
  await flush();
  assert.deepEqual(h.ajaxCalls, [{ name: 'createGroup', param: { groupname: '', accountIds: ['u1'] } }]);
});

check('createDiscussion：无 accountid 且只选自己 → 直接 cb(accounts,false) 且不发请求', async () => {
  const h = make();
  const results: unknown[] = [];
  h.script.createDiscussion(undefined, (accounts, isCreated) => results.push([accounts, isCreated]));
  await flush();
  const settings = (h.dialogCalls[0] as { SelectUserSettings: { callback: (users: SelectedUser[]) => void } })
    .SelectUserSettings;
  settings.callback([{ accountId: 'me' }]);
  await flush();
  assert.deepEqual(results, [[[{ accountId: 'me' }], false]]);
  assert.deepEqual(h.ajaxCalls, []);
});

check('createDiscussion：带 accountid → 过滤后补 id，成功 cb(data,true)', async () => {
  const h = make();
  const results: unknown[] = [];
  h.script.createDiscussion('u9', (accounts, isCreated) => results.push([accounts, isCreated]));
  await flush();
  const settings = (h.dialogCalls[0] as { SelectUserSettings: { callback: (users: SelectedUser[]) => void } })
    .SelectUserSettings;
  settings.callback([{ accountId: 'u1' }, { accountId: 'me' }]);
  await flush();
  // 既有行为：过滤条件用 ||（几乎总为真），因此除「同时等于我和 accountid」外都会保留；
  // 'me' 在这里也保留（不是本批要改的业务行为，原样断言）。
  assert.deepEqual(h.ajaxCalls, [{ name: 'createDiscussion', param: { accountIds: ['u1', 'me', 'u9'] } }]);
  assert.deepEqual(results, [[{ created: true }, true]]);
});

check('首次使用才加载，真实群聊回调与旧版一致', async () => {
  async function choose(run: typeof current) {
    const h = make(run);
    assert.deepEqual(h.imports, []);
    h.script.addGroupMembers({ id: 'group', type: 1, projectId: 'project' });
    if (run === current) assert.deepEqual(h.dialogCalls, []);
    await flush();
    assert.equal(h.dialogCalls.length, 1);
    const { SelectUserSettings: settings, ...params } = h.dialogCalls[0] as {
      SelectUserSettings: { callback: (users: SelectedUser[]) => void; projectId: string; filterAccountIds: string[] };
    };
    const { callback, ...settingsWithoutCallback } = settings;
    callback([{ accountId: 'u1', fullname: '甲' }]);
    await flush();
    assert.equal(h.imports.length, run === current ? 1 : 0);
    return { params, settingsWithoutCallback, ajaxCalls: h.ajaxCalls, hints: h.hints };
  }
  assert.deepEqual(await choose(current), await choose(legacy));
});

check('加载中连点仅提示一次失败，再点击可以重试并完成选择', async () => {
  const h = make(current, 1);
  const results: unknown[] = [];
  h.script.addGroupMembers({ id: 'discarded', type: 1 });
  h.script.createDiscussion(undefined, (...args) => results.push(args));
  assert.deepEqual(h.imports, []);
  await flush();
  assert.equal(h.imports.length, 1);
  assert.deepEqual(h.alerts, [['加载失败，请重试', 2]]);
  assert.deepEqual(h.dialogCalls, []);
  assert.deepEqual(h.ajaxCalls, []);

  h.script.createDiscussion(undefined, (...args) => results.push(args));
  await flush();
  assert.equal(h.imports.length, 2);
  assert.equal(h.dialogCalls.length, 1);
  const { SelectUserSettings: settings } = h.dialogCalls[0] as {
    SelectUserSettings: { callback: (users: SelectedUser[]) => void };
  };
  settings.callback([{ accountId: 'u2' }]);
  assert.deepEqual(results, [[[{ accountId: 'u2' }], false]]);
  assert.deepEqual(h.alerts, [['加载失败，请重试', 2]]);
});

check('parseDefaultGroupAvatarTone：覆盖 default.(png|gif) 与 default1~24，自定义群图与个人头像零误伤', () => {
  const { parseDefaultGroupAvatarTone } = make().script;
  const validUrls = [
    'https://p1.mingdaoyun.cn/GroupAvatar/default.png',
    'https://p1.mingdaoyun.cn/GroupAvatar/default.gif',
    'https://p1.mingdaoyun.cn/GroupAvatar/default1.png?imageView2/1/w/100/h/100/q/90',
    'https://p1.mingdaoyun.cn/GroupAvatar/default24.png#hash',
    '/GroupAvatar/default12.PNG?v=1',
  ];
  for (const url of validUrls) {
    const tone = parseDefaultGroupAvatarTone(url, 'group-alpha');
    assert.ok(tone === 0 || tone === 1 || tone === 2 || tone === 3, `应命中默认群头像并返 0~3: ${url}`);
  }

  const ignoredUrls = [
    'https://p1.mingdaoyun.cn/GroupAvatar/9f8c7b6a-custom.png',
    'https://p1.mingdaoyun.cn/GroupAvatar/default_custom.png',
    'https://p1.mingdaoyun.cn/UserAvatar/default.png',
    'https://p1.mingdaoyun.cn/UserAvatar/default.gif',
    'https://p1.mingdaoyun.cn/UserAvatar/default1.png?imageView2/1/w/100',
    '',
    null,
    undefined,
  ];
  for (const url of ignoredUrls) {
    assert.equal(parseDefaultGroupAvatarTone(url, 'group-alpha'), null, `不应误伤非默认群头像: ${String(url)}`);
  }
});

check('parseDefaultGroupAvatarTone：多群确定性分色与跨组件一致性', () => {
  const { parseDefaultGroupAvatarTone } = make().script;
  const baseUrl = 'https://p1.mingdaoyun.cn/GroupAvatar/default.png?imageView2/1/w/100/h/100/q/90';
  const tones = new Set<number>();
  for (let i = 0; i < 32; i++) {
    const groupId = `group-id-${i}`;
    const first = parseDefaultGroupAvatarTone(baseUrl, groupId);
    const second = parseDefaultGroupAvatarTone(baseUrl, groupId);
    assert.equal(first, second, '同一 (url, seedKey) 返回值必须恒等');
    assert.ok(first !== null);
    tones.add(first);
  }
  assert.deepEqual([...tones].sort(), [0, 1, 2, 3], '不同 groupId 应稳定覆盖全部 4 档语义色');
});

check('SessionItem 窄栏 Tooltip：默认群头像直接返回原生 <div>，单聊与自定义头像保持 <img>', () => {
  const React: typeof import('react') = require('react');
  const cx: typeof import('classnames') = require('classnames');
  const _ = require('lodash');
  const { parseDefaultGroupAvatarTone } = make().script;
  const sessionItemTarget = 'src/pages/chat/components/SessionItem/index.tsx';
  const compiled = harness.transformSync(harness.readSource(sessionItemTarget), {
    filename: sessionItemTarget,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);

  const tooltipChildren: unknown[] = [];
  const TooltipStub = ({ children }: { children?: unknown }) => {
    tooltipChildren.push(children);
    return children;
  };
  const mod = { exports: {} as { default?: new (props: Record<string, unknown>) => { render: () => unknown } } };
  new Function('module', 'exports', 'require', 'md', '_l', compiled.code)(
    mod,
    mod.exports,
    (dep: string) => {
      switch (dep) {
        case 'react':
        case 'react/jsx-runtime':
          return require(dep);
        case 'classnames':
          return cx;
        case 'lodash':
          return _;
        case 'ming-ui':
          return { Icon: () => null };
        case 'ming-ui/antd-components':
          return { Tooltip: TooltipStub };
        case '../../utils/group':
          return { parseDefaultGroupAvatarTone };
        case '../../utils/prefetchChatPanel':
          return { __esModule: true, default: () => {} };
        case './index.less':
          return {};
        default:
          throw new Error(`SessionItem 未预期的依赖：${dep}`);
      }
    },
    { global: { Account: { accountId: 'me' } } },
    (msg: string) => msg,
  );
  const SessionItem = mod.exports.default;
  assert.ok(SessionItem);

  const renderNarrow = (item: Record<string, unknown>) => {
    tooltipChildren.length = 0;
    const inst = new SessionItem({ item, isActive: false, isHover: false, visible: false });
    const tree = inst.render() as { props: { children: unknown } };
    const collectTooltips = (node: unknown): void => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach(collectTooltips);
        return;
      }
      const el = node as { type?: unknown; props?: { children?: unknown } };
      if (el.type === TooltipStub) {
        tooltipChildren.push(el.props?.children);
      }
      if (el.props?.children) collectTooltips(el.props.children);
    };
    collectTooltips(tree);
    return tooltipChildren[0] as { type?: unknown; props?: Record<string, unknown> };
  };

  // 1) 群聊默认头像 → 原生 <div> + ChatGroupDefaultAvatar + data-group-tone
  const defaultGroupNode = renderNarrow({
    id: 'g-1',
    value: 'g-1',
    groupId: 'g-1',
    name: '产品研发群',
    isGroup: true,
    isPost: true,
    logo: 'https://p1.mingdaoyun.cn/GroupAvatar/default3.png?imageView2/1/w/100',
  });
  assert.equal(defaultGroupNode.type, 'div', '窄栏默认群头像必须是原生 <div> 以支持 Tooltip 事件透传');
  assert.match(String(defaultGroupNode.props?.['className']), /\bChatGroupDefaultAvatar\b/);
  assert.doesNotMatch(String(defaultGroupNode.props?.['className']), /\bisDiscussion\b/);
  const expectedTone = parseDefaultGroupAvatarTone(
    'https://p1.mingdaoyun.cn/GroupAvatar/default3.png?imageView2/1/w/100',
    'g-1',
  );
  assert.equal(defaultGroupNode.props?.['data-group-tone'], expectedTone);

  // 2) 讨论组（isPost: false）默认头像 → 含 isDiscussion 类
  const discussionNode = renderNarrow({
    id: 'd-1',
    value: 'd-1',
    groupId: 'd-1',
    name: '临时讨论组',
    isGroup: true,
    isPost: false,
    logo: 'https://p1.mingdaoyun.cn/GroupAvatar/default.png',
  });
  assert.equal(discussionNode.type, 'div');
  assert.match(String(discussionNode.props?.['className']), /\bChatGroupDefaultAvatar\b/);
  assert.match(String(discussionNode.props?.['className']), /\bisDiscussion\b/);

  // 3) 单聊（isGroup: false）恒走 <img>，不被群头像逻辑拦截
  const directUserNode = renderNarrow({
    id: 'u-1',
    value: 'u-1',
    name: '张三',
    isGroup: false,
    logo: 'https://p1.mingdaoyun.cn/GroupAvatar/default.png',
  });
  assert.equal(directUserNode.type, 'img', 'isGroup: false 单聊必须保持 <img>');

  // 4) 自定义群头像保持 <img>
  const customGroupNode = renderNarrow({
    id: 'g-2',
    value: 'g-2',
    groupId: 'g-2',
    name: '自定义群',
    isGroup: true,
    isPost: true,
    logo: 'https://p1.mingdaoyun.cn/GroupAvatar/custom-upload-9a8b.png',
  });
  assert.equal(customGroupNode.type, 'img', '自定义群头像必须保持 <img>');

  // 5) 文件传输助手（file-transfer）即使携带旧位图 logo 也渲染现代矢量徽章 .chat_uploadhelper
  const fileTransferNode = renderNarrow({
    id: 'file-transfer',
    value: 'file-transfer',
    name: '文件传输助手',
    isGroup: false,
    logo: 'https://p1.mingdaoyun.cn/GroupAvatar/file-transfer.png',
  });
  assert.equal(fileTransferNode.type, 'div', 'file-transfer 必须渲染原生 <div> 矢量徽章');
  assert.match(String(fileTransferNode.props?.['className']), /\bchat_uploadhelper\b/);
});

async function main(): Promise<void> {
  let passed = 0;
  for (const item of checks) {
    try {
      await item.run();
      passed += 1;
      console.log(`  ✓ ${item.name}`);
    } catch (err) {
      console.error(`  ✗ ${item.name}`);
      console.error(err);
      process.exitCode = 1;
      return;
    }
  }
  console.log(`chat/group 行为规格通过：${passed} 项`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
