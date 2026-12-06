/**
 * 浏览器目标版本号在四处各写了一份，必须全部一致。
 *
 * 四处：.babelrc 的 development / production 两个 env 块，
 * CI/webpack.config.ts 和 CI/webpack.mingo-entry-widget.config.ts
 * 各自的 EsbuildPlugin target。
 *
 * 【为什么值得立门禁】改漏一处**不会报任何错**，只是那一部分产物按另一个目标编译。
 * 表现是「某个第三方库在老设备上白屏，别的都好」这种极难归因的故障。
 * 2026-12-06 根据近 94 天生产访问日志将基线升至 Chrome 111 + iOS Safari 17.0。
 * 真实客户端最低为 Redmi Note 13 Pro 的 Chrome 111 WebView 与内网的 iOS 17.0。
 * 本轮补齐独立 Mingo Widget 的 Esbuild 目标检查，防止其再次落在 Chrome 58。
 *
 * 本门禁只管**一致性**，不管具体取值 —— 取值是业务决定，改的时候四处一起改就行。
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('../scripts/spec-harness.ts');

const pickEsbuildTargets = (src: string) =>
  [...src.matchAll(/\bnew\s+EsbuildPlugin\s*\(\s*\{[^{}]*?\btarget\s*:\s*['"]chrome(\d+)['"]/g)].map(m => m[1]);

/** 每个来源报出它声明的所有 chrome 目标版本 */
const SOURCES = [
  {
    file: '.babelrc',
    pick: (src: string) => [...src.matchAll(/"chrome"\s*:\s*"(\d+)"/g)].map(m => m[1]),
    expect: 2, // development / production 两个 env 块
  },
  {
    file: 'CI/webpack.config.ts',
    pick: pickEsbuildTargets,
    expect: 1,
  },
  {
    file: 'CI/webpack.mingo-entry-widget.config.ts',
    pick: pickEsbuildTargets,
    expect: 1,
  },
];

const found = [];

for (const s of SOURCES) {
  const abs = path.join(ROOT, s.file);

  assert.ok(fs.existsSync(abs), `${s.file} 不存在 —— 门禁的扫描清单过期了`);

  const versions = s.pick(fs.readFileSync(abs, 'utf8'));

  assert.strictEqual(
    versions.length,
    s.expect,
    `${s.file} 里找到 ${versions.length} 处 chrome 目标声明，预期 ${s.expect} 处。` +
      '要么是新增/删除了声明（把本门禁的清单一起改掉），要么是匹配规则跟不上写法变化了。',
  );

  for (const v of versions) found.push({ file: s.file, version: v });
}

const distinct = [...new Set(found.map(f => f.version))];

assert.strictEqual(
  distinct.length,
  1,
  '浏览器目标版本不一致，改漏了：\n  ' +
    found.map(f => `${f.file} -> chrome ${f.version}`).join('\n  ') +
    '\n四处必须写同一个版本号（见本文件头）。',
);

console.log(`babel browser target consistency test passed（四处均为 chrome ${distinct[0]}）`);
