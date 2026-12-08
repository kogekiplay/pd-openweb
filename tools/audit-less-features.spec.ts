const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
const { describe, it }: typeof import('node:test') = require('node:test');

const {
  auditLessScope,
  auditLessSource,
  main,
  stripLessComments,
}: import('./audit-less-features.ts').AuditLessFeaturesExports = require('./audit-less-features.ts');

const ROOT = path.resolve(__dirname, '..');

describe('tools/audit-less-features', () => {
  describe('精准拦截全部 10 项 Less 专有语法维度', () => {
    it('1. 拦截 @var: 变量定义与 2. @var 变量引用', async () => {
      const src = `
        @primary: #1677ff;
        @offset: 10px;
        @ruleset: { color: red; };
        .box {
          color: @primary;
          left: -@offset;
          @ruleset();
        }
      `;
      const issues = await auditLessSource(src, 'vars.less');
      const kinds = issues.map(i => i.kind);
      assert.equal(kinds.filter(k => k === 'var-def').length, 3);
      assert.equal(kinds.filter(k => k === 'var-ref').length, 3);
    });

    it('3. 拦截 @{var} 选择器、属性名与字符串插值', async () => {
      const src = `
        .@{prefix}-card {
          border-@{dir}-color: var(--color-border-primary);
          content: "@{label}";
        }
      `;
      const issues = await auditLessSource(src, 'interp.less');
      const interps = issues.filter(i => i.kind === 'var-interpolation');
      assert.equal(interps.length, 3);
    });

    it('4. 拦截 Mixin 定义与 5. Mixin 调用（含带参、无参、类名调用）', async () => {
      const src = `
        .tri(@len: 6px) {
          border-width: @len;
        }
        .plainMixin() {
          display: flex;
        }
        .target {
          .tri(8px);
          .plainMixin();
          .someClass;
        }
      `;
      const issues = await auditLessSource(src, 'mixin.less');
      assert.equal(issues.filter(i => i.kind === 'mixin-def').length, 2);
      assert.equal(issues.filter(i => i.kind === 'mixin-call').length, 3);
    });

    it('6. 拦截 &:extend(...) 与 :extend(...)', async () => {
      const src = `
        .a {
          &:extend(.base);
        }
        .b:extend(.base all) {
          color: var(--color-text-primary);
        }
      `;
      const issues = await auditLessSource(src, 'extend.less');
      assert.equal(issues.filter(i => i.kind === 'extend').length, 2);
    });

    it('7. 拦截 Less 内置函数与双参 rgba(#hex, a)', async () => {
      const src = `
        .box {
          color: fade(#000000, 50%);
          border-color: darken(#1677ff, 10%);
          background: rgba(#123456, 0.5);
          background-color: saturate(#1677ff, 20%);
          outline-color: contrast(#000000);
          content: escape("a b");
          z-index: length(1, 2, 3);
          order: extract(1 2 3, 2);
        }
      `;
      const issues = await auditLessSource(src, 'funcs.less');
      assert.equal(issues.filter(i => i.kind === 'less-function').length, 8);
    });

    it("8. 拦截 ~'...' / ~\"...\" 转义串与反引号内联 JS（含 UTF-8 BOM 与 CRLF）", async () => {
      const src =
        '\uFEFF.box {\r\n' +
        "  width: calc(~'100% - 20px');\r\n" +
        '  max-width: ~"calc(100vw - 32px)";\r\n' +
        '  z-index: `1 + 1`;\r\n' +
        '}\r\n';
      const issues = await auditLessSource(src, 'escaped.less');
      assert.equal(issues.filter(i => i.kind === 'escaped-or-js').length, 3);
    });

    it('9. 拦截脱离 calc/min/max/clamp 的编译期裸算术', async () => {
      const src = `
        .box {
          width: 70px * 2;
          height: 10px + 20px;
          right: 24px - 6px;
          margin-left: 100px / 2;
        }
      `;
      const issues = await auditLessSource(src, 'arith.less');
      assert.equal(issues.filter(i => i.kind === 'bare-arithmetic').length, 4);
    });

    it("10. 拦截 when 守卫、选择器块内嵌 @import、@import (options) 与 @import '~...'", async () => {
      const src = `
        @import (reference) './vars.less';
        @import '~antd/dist/reset.css';
        .loop(@n) when (@n > 0) {
          width: @n;
        }
        .card when (true) {
          color: red;
        }
        .wrapper {
          @import './arrow.less';
        }
      `;
      const issues = await auditLessSource(src, 'guard-import.less');
      assert.equal(issues.filter(i => i.kind === 'import-options').length, 1);
      assert.equal(issues.filter(i => i.kind === 'import-tilde').length, 1);
      assert.equal(issues.filter(i => i.kind === 'guard').length, 2);
      assert.equal(issues.filter(i => i.kind === 'nested-import').length, 1);
    });
  });

  describe('标准 CSS 与合法嵌套零误报', () => {
    it('放行 color-mix、单参 CSS 滤镜、font/grid/aspect-ratio/border-radius 斜杠、--x: 1 !important、&-item 与注释内 @var', async () => {
      const src = `
        @charset "utf-8";
        @import './base.less';

        // @randomNum: \`Math.random()\`; @{ignored} fade(#fff, 50%) ~'100% - 1px'
        /*
         * @modal-body-padding: 24px;
         * @{ignoredBlock}
         * .mixin() { color: red; }
         */
        .card {
          --x: 1 !important;
          --bg: var(--color-background-card);
          color: color-mix(in srgb, var(--color-primary) 50%, transparent);
          background: rgba(0, 0, 0, 0.5);
          border-color: rgb(255 0 0 / 50%);
          backdrop-filter: saturate(160%) blur(12px);
          -webkit-backdrop-filter: saturate(160%);
          filter: saturate(1.5) opacity(0.5) grayscale(100%) invert(1) contrast(1.2);
          font: 14px/20px -apple-system, BlinkMacSystemFont, sans-serif;
          grid-column: 1 / 3;
          grid-row: 1 / span 2;
          grid-area: 1 / 1 / 2 / 2;
          aspect-ratio: 16 / 9;
          border-radius: 10px / 20px;
          background-image: url(http://example.com/icons/test.png);
          width: calc(100% - 20px);
          min-width: min(100%, 320px);
          max-width: max(200px + 20px, 50%);
          font-size: clamp(12px, 1vw + 8px, 24px);

          &-item {
            display: flex;
          }
          &--active {
            opacity: 1;
          }
          &__icon {
            width: 16px;
          }
        }

        @media (min-width: 768px) and (min-aspect-ratio: 16/9) {
          .card {
            padding: var(--space-4);
          }
        }
        @supports (backdrop-filter: blur(8px)) {
          .card {
            backdrop-filter: blur(8px);
          }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @-webkit-keyframes spin {
          to { transform: rotate(360deg); }
        }
        @layer utilities {
          .u-flex { display: flex; }
        }
        @container (min-width: 300px) {
          .card { display: grid; }
        }
      `;
      const issues = await auditLessSource(src, 'valid-modern.less');
      assert.deepEqual(issues, []);
    });

    it('stripLessComments 正确保留 url(http://...) 不误吞协议双斜杠，同时剥离注释内 @{var}', () => {
      const raw = `
        // @{inLineComment}
        /* @{inBlockComment} */
        .a { background: url(http://cdn.example.com/a.png); content: "// not a comment @{real}"; }
      `;
      const stripped = stripLessComments(raw);
      assert.ok(!stripped.includes('@{inLineComment}'));
      assert.ok(!stripped.includes('@{inBlockComment}'));
      assert.ok(stripped.includes('url(http://cdn.example.com/a.png)'));
      assert.ok(stripped.includes('@{real}'));
    });
  });

  describe('CLI --check 与 --scope 行为', () => {
    it('临时目录无违规退出 0，含违规退出 1', async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-less-features-'));
      try {
        const cleanDir = path.join(tmpDir, 'clean');
        const dirtyDir = path.join(tmpDir, 'dirty');
        fs.mkdirSync(cleanDir, { recursive: true });
        fs.mkdirSync(dirtyDir, { recursive: true });
        fs.writeFileSync(path.join(cleanDir, 'ok.less'), '.ok { width: calc(100% - 12px); }\n');
        fs.writeFileSync(path.join(dirtyDir, 'bad.less'), '@bad: 10px;\n.bad { width: @bad; }\n');

        assert.equal(await main(['--check', '--scope', 'clean'], tmpDir), 0);
        assert.equal(await main(['--check', '--scope', 'dirty'], tmpDir), 1);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });

  describe('仓库全仓零容忍回归门禁', () => {
    it('全仓 src/ 全部 .less 文件违规数必须严格为 0', async () => {
      const result = await auditLessScope(ROOT, ['src']);
      assert.ok(result.fileCount >= 600, `期望扫描全仓 .less 文件（>= 600），实际 ${result.fileCount}`);
      assert.deepEqual(
        result.issues,
        [],
        `全仓发现 Less 专有语法回流：\n${result.issues.map(i => `${i.filename}:${i.line} [${i.kind}] ${i.message}`).join('\n')}`,
      );
    });
  });
});
