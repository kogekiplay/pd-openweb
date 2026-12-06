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
