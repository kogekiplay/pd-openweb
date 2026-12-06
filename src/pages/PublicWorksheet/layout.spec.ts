(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const fs: typeof import('node:fs') = require('node:fs');
  const path: typeof import('node:path') = require('node:path');
  const { transformFileSync }: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');

  interface PublicWorksheetLayoutInput {
    coverPic?: string | null;
    coverParam?: string | readonly string[] | null;
    layout?: string | number | boolean | null;
    bgParam?: string | readonly string[] | null;
    loading?: boolean;
  }

  interface PublicWorksheetLayoutState {
    hideBg: boolean;
    hasEffectiveCover: boolean;
    layoutMode: 1 | 2;
    showInlineCover: boolean;
    compactNoCover: boolean;
    showTopBar: boolean;
  }

  function loadPublicWorksheetExports(): {
    resolvePublicWorksheetLayoutState: (input: PublicWorksheetLayoutInput) => PublicWorksheetLayoutState;
    readDocThemeMode: () => 'light' | 'dark';
    resolvePublicWorksheetCoverBgColor: (theme: string, themeMode: 'light' | 'dark') => string;
  } {
    const compiled = transformFileSync(path.join(__dirname, 'PublicWorksheet.tsx'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    assert.ok(compiled?.code, '编译 PublicWorksheet.tsx 失败');

    const mod: { exports: Record<string, unknown> } = { exports: {} };
    const noop = () => null;
    const styledProxy = { div: () => noop };

    const localRequire = (req: string): unknown => {
      if (req === 'react' || req === 'react/jsx-runtime' || req === 'lodash' || req === 'classnames' || req === 'prop-types') {
        return require(req);
      }
      if (req === '@ant-design/colors') return require('@ant-design/colors');
      if (req === 'styled-components') return { __esModule: true, default: styledProxy };
      if (req === 'ming-ui') return { Button: noop, Dialog: noop, RichText: noop, ScrollView: noop, Skeleton: noop };
      if (req === 'ming-ui/components/DocumentTitle') return noop;
      if (req === 'worksheet/components/Basics') return { Absolute: noop, FormTopImgCon: noop };
      if (req === 'worksheet/components/ShareState') return { VerificationPass: noop };
      if (req === 'src/common/theme/palette') return { buildThemeVars: () => ({}), PLATFORM_PRIMARY: '#1677ff' };
      if (req === 'src/common/theme/applyThemeVars') return { applyAppTheme: noop };
      if (req === './index.less') return {};
      return new Proxy(
        {},
        {
          get: (_target, prop) => (prop === '__esModule' ? true : prop === 'default' ? noop : noop),
        },
      );
    };

    new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
    const resolver = mod.exports['resolvePublicWorksheetLayoutState'];
    const readTheme = mod.exports['readDocThemeMode'];
    const resolveCoverBg = mod.exports['resolvePublicWorksheetCoverBgColor'];
    assert.equal(typeof resolver, 'function', 'PublicWorksheet.tsx 必须导出 resolvePublicWorksheetLayoutState');
    assert.equal(typeof readTheme, 'function', 'PublicWorksheet.tsx 必须导出 readDocThemeMode');
    assert.equal(typeof resolveCoverBg, 'function', 'PublicWorksheet.tsx 必须导出 resolvePublicWorksheetCoverBgColor');
    return {
      resolvePublicWorksheetLayoutState: resolver as (input: PublicWorksheetLayoutInput) => PublicWorksheetLayoutState,
      readDocThemeMode: readTheme as () => 'light' | 'dark',
      resolvePublicWorksheetCoverBgColor: resolveCoverBg as (theme: string, themeMode: 'light' | 'dark') => string,
    };
  }

  const { resolvePublicWorksheetLayoutState, readDocThemeMode, resolvePublicWorksheetCoverBgColor } =
    loadPublicWorksheetExports();

  // 1. 无封面默认（layout=1）：进入紧凑无封面态，去掉大蓝头，展示 4px 主题色顶细线
  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: '',
      coverParam: undefined,
      layout: 1,
      bgParam: undefined,
      loading: false,
    }),
    {
      hideBg: false,
      hasEffectiveCover: false,
      layoutMode: 1,
      showInlineCover: false,
      compactNoCover: true,
      showTopBar: true,
    },
  );

  // 2. 空白字符串封面同样视为无封面
  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: '   ',
      coverParam: undefined,
      layout: 2,
      bgParam: undefined,
      loading: false,
    }),
    {
      hideBg: false,
      hasEffectiveCover: false,
      layoutMode: 2,
      showInlineCover: false,
      compactNoCover: true,
      showTopBar: true,
    },
  );

  // 3. layout=1 有封面：展示背景封面，不展示卡片内横幅，隐藏半透 TopBar 避免糊在封面上
  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: 'https://cdn.example.com/cover.jpg',
      coverParam: undefined,
      layout: 1,
      bgParam: undefined,
      loading: false,
    }),
    {
      hideBg: false,
      hasEffectiveCover: true,
      layoutMode: 1,
      showInlineCover: false,
      compactNoCover: false,
      showTopBar: false,
    },
  );

  // 4. layout=2 有封面：卡片内横幅保持自然宽高比，不展示 TopBar
  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: 'https://cdn.example.com/banner.jpg',
      coverParam: undefined,
      layout: 2,
      bgParam: undefined,
      loading: false,
    }),
    {
      hideBg: false,
      hasEffectiveCover: true,
      layoutMode: 2,
      showInlineCover: true,
      compactNoCover: false,
      showTopBar: false,
    },
  );

  // 5. URL 传 cover=no：无论 layout=1 还是 layout=2，统一判定无有效封面并走紧凑无封面态
  for (const layout of [1, 2]) {
    assert.deepEqual(
      resolvePublicWorksheetLayoutState({
        coverPic: 'https://cdn.example.com/cover.jpg',
        coverParam: 'no',
        layout,
        bgParam: undefined,
        loading: false,
      }),
      {
        hideBg: false,
        hasEffectiveCover: false,
        layoutMode: layout as 1 | 2,
        showInlineCover: false,
        compactNoCover: true,
        showTopBar: true,
      },
    );
  }

  // 重复查询参数由 getRequest 解析为数组，保留旧版仅识别单个 no 的语义。
  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: 'https://cdn.example.com/cover.jpg',
      coverParam: ['no', 'yes'],
      bgParam: ['no', 'yes'],
    }),
    {
      hideBg: false,
      hasEffectiveCover: true,
      layoutMode: 1,
      showInlineCover: false,
      compactNoCover: false,
      showTopBar: false,
    },
  );

  // 6. 嵌入态 bg=no（hideBg=true）：保留原有内嵌语义（有封面且非 cover=no 仍展示内嵌横幅，无 TopBar）
  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: 'https://cdn.example.com/cover.jpg',
      coverParam: undefined,
      layout: 1,
      bgParam: 'no',
      loading: false,
    }),
    {
      hideBg: true,
      hasEffectiveCover: true,
      layoutMode: 1,
      showInlineCover: true,
      compactNoCover: false,
      showTopBar: false,
    },
  );

  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: 'https://cdn.example.com/cover.jpg',
      coverParam: 'no',
      layout: 1,
      bgParam: 'no',
      loading: false,
    }),
    {
      hideBg: true,
      hasEffectiveCover: false,
      layoutMode: 1,
      showInlineCover: false,
      compactNoCover: false,
      showTopBar: false,
    },
  );

  // 7. loading=true 时不展示内嵌封面与 TopBar
  assert.deepEqual(
    resolvePublicWorksheetLayoutState({
      coverPic: 'https://cdn.example.com/cover.jpg',
      coverParam: undefined,
      layout: 2,
      bgParam: undefined,
      loading: true,
    }),
    {
      hideBg: false,
      hasEffectiveCover: true,
      layoutMode: 2,
      showInlineCover: false,
      compactNoCover: false,
      showTopBar: false,
    },
  );

  // 8. 源码守卫：Chrome 103 WebView 合规、零桌面壳层侵入、无旧大空档回退
  const publicTsx = fs.readFileSync(path.join(__dirname, 'PublicWorksheet.tsx'), 'utf8');
  const fillTsx = fs.readFileSync(path.join(__dirname, 'FillWorksheet.tsx'), 'utf8');
  const indexLess = fs.readFileSync(path.join(__dirname, 'index.less'), 'utf8');
  const bgContainerTsx = fs.readFileSync(
    path.resolve(__dirname, '../FormExtend/PublicWorksheetConfig/components/BgContainer.tsx'),
    'utf8',
  );

  for (const [label, src] of [
    ['PublicWorksheet.tsx', publicTsx],
    ['FillWorksheet.tsx', fillTsx],
    ['PublicWorksheet/index.less', indexLess],
    ['BgContainer.tsx', bgContainerTsx],
  ] as const) {
    assert.equal(/desktopModern|data-pd-desktop/.test(src), false, `${label} 严禁引用桌面现代化壳层`);
  }

  for (const forbiddenCss of [/\bcolor-mix\s*\(/, /\boklch\s*\(/, /@property\b/, /:has\s*\(/]) {
    assert.equal(forbiddenCss.test(indexLess), false, `PublicWorksheet/index.less 禁止使用 Chrome 103 违禁特性: ${forbiddenCss}`);
  }

  assert.equal(/margin:\s*100px\s+10px\s+5px/.test(indexLess), false, '不得残留移动端无封面 100px 顶部大空档');
  assert.equal(/^\s*\.bgHeader\s*\{\s*height:\s*180px\s*!important;/m.test(indexLess), false, '不得保留全局 180px 裸 .bgHeader 蓝墙');
  assert.match(indexLess, /@media\s*\(min-width:\s*1200px\)\s*\{\s*\.publicWorksheet:not\(\.hideBg\)/, '大屏宽度规则必须限定在 .publicWorksheet:not(.hideBg) 内');
  assert.match(indexLess, /\.RadioGroupCon\.isPlainOption/, '必须包含公开表单移动端单选触控选择块样式');
  assert.equal(
    /\.Radio-box\s*\{[^}]*&-round\s*\{/s.test(indexLess),
    false,
    '.isPlainOption 内不得无条件覆盖 .Radio-box-round 尺寸（否则未选中单选框会露出蓝点）',
  );
  assert.match(
    indexLess,
    /&:not\(\.checked\)\s+\.Radio-box-round\s*\{[^}]*width:\s*0;[^}]*height:\s*0;/s,
    '必须显式收零未选中态 .Radio-box-round',
  );
  assert.match(
    indexLess,
    /&\.checked\s*\{[\s\S]*?\.Radio-box-round\s*\{[^}]*width:\s*8px;[^}]*height:\s*8px;[^}]*top:\s*3px;[^}]*left:\s*3px;/s,
    '选中态 .Radio-box-round 必须在 16px 外框内精确居中（8px / top:3px / left:3px）',
  );
  assert.match(
    indexLess,
    /&:not\(\.TxtLeft\):not\(\.TxtRight\)\s+\.submitBtn\s*\{[^}]*display:\s*block;[^}]*width:\s*100%\s*!important;[^}]*max-width:\s*100%\s*!important;/s,
    '移动端默认提交按钮必须铺满通栏',
  );
  assert.match(publicTsx, /buildThemeVars\(/, 'PublicWorksheet 必须注入 buildThemeVars 主题变量');
  assert.equal(/3px 3px 0 0/.test(publicTsx), false, 'TopBar 不得残留硬编码 3px 3px 0 0 圆角');
  assert.match(fillTsx, /minHeight=\{0\}/, '公开表单只读描述必须去掉强制 64px minHeight');
  assert.match(
    fillTsx,
    /const\s+isFixedRight\s*=\s*!browserIsMobile\(\)\s*&&\s*_\.get\(advancedSetting,\s*'tabposition'\)\s*===\s*'4'/,
    'isFixedRight 必须包含 !browserIsMobile() 守卫，防止移动端右侧标签分栏破版',
  );
  assert.equal(
    /rgba\(0,\s*0,\s*0,\s*0\.45\)/.test(fillTsx),
    false,
    '浅色主题提交按钮不得使用低对比 rgba(0, 0, 0, 0.45)',
  );
  assert.match(
    fillTsx,
    /new\s+TinyColor\(themeBgColor\)\.isDark\(\)\s*\?\s*'var\(--color-white\)'\s*:\s*'var\(--color-black\)'/,
    '浅色主题提交按钮字色必须固定深墨色 var(--color-black)，防止暗色模式下反转失明',
  );
  // 9. P0-USER 暗色模式回放验证
  assert.equal(readDocThemeMode(), 'light', '无 DOM 沙箱下 readDocThemeMode 应安全回退为 light');
  const lightCoverBg = resolvePublicWorksheetCoverBgColor('#1677ff', 'light');
  const darkCoverBg = resolvePublicWorksheetCoverBgColor('#1677ff', 'dark');
  assert.notEqual(darkCoverBg, lightCoverBg, '暗色有封面态底色不得复用亮色阶 generate(theme)[0]');
  assert.match(darkCoverBg, /^#[0-3]/i, '暗色有封面态底色应为深色夜幕阶');
  assert.equal(/buildThemeVars\([^,]+,\s*'light'\)/.test(publicTsx), false, 'PublicWorksheet 不得硬编码 buildThemeVars(..., "light")');
  assert.match(indexLess, /\[data-theme='dark'\][\s\S]*?\.publicWorksheetLogo/, '暗色模式必须为透明企业 Logo 提供浅色衬底');
  assert.match(
    indexLess,
    /\[data-theme='dark'\][\s\S]*?\.customMobileFormContainer[\s\S]*?var\(--color-background-input\)/,
    '暗色模式下公开表单输入与单多选胶囊必须统一为 var(--color-background-input)',
  );
  assert.match(
    indexLess,
    /\.logo\s*\{[^}]*height:\s*36px\s*!important;[^}]*max-width:\s*min\(240px,\s*calc\(100%\s*-\s*56px\)\);[^}]*max-height:\s*40px;[^}]*object-fit:\s*contain;/s,
    '移动端公开表单 Logo 高度必须保持清晰（36px）且不拉伸、不撞语言切换钮',
  );
  assert.equal(/max-height:\s*24px/.test(indexLess), false, '移动端 Logo 不得回退至 24px 过小尺寸');
  assert.match(
    indexLess,
    /\.CheckboxGroupCon\s*\{[\s\S]*?min-height:\s*36px;/,
    '必须包含公开表单平铺多选 .CheckboxGroupCon 触控胶囊样式',
  );
  assert.match(
    indexLess,
    /\.customFormTextarea:not\(\.controlDisabled\)/,
    '必须将 .customFormTextarea 纳入现代输入框圆角/浅底样式',
  );
  assert.match(
    indexLess,
    /\.submitCon\s*\{[\s\S]*?&:last-child\s*\{[^}]*padding-bottom:\s*env\(safe-area-inset-bottom,\s*0px\);/s,
    '无底部 .mingdaoCon 时必须由 .submitCon:last-child 承担底部安全区',
  );
  assert.match(
    indexLess,
    /\.mingdaoCon\s*\{[\s\S]*?padding:\s*var\(--space-3\)\s+0\s+calc\(var\(--space-5\)\s*\+\s*env\(safe-area-inset-bottom,\s*0px\)\);/s,
    '有底部 .mingdaoCon 时必须由 .mingdaoCon 承担底部安全区',
  );
  assert.match(bgContainerTsx, /compactNoCover\s*=\s*false/, 'BgContainer 必须通过显式默认 false 的 compactNoCover 控制无封面紧凑态');

  console.log('PASS PublicWorksheet/layout.spec: 封面/无封面/cover=no/hideBg 布局判定与 Chrome 103 守卫全部通过');
})();
