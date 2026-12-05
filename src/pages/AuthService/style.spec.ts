const assert = require('assert');
const fs = require('fs');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const { transformFileSync } = require('../../../scripts/spec-harness.ts');
const { ServerStyleSheet } = require('styled-components');

function requireEsm(file: string, stubs: Record<string, unknown> = {}) {
  // exports 上挂的是被测模块的导出，形状由被测代码决定；不标类型
  // 的话推成 {}，下游每读一个导出都是一条 TS2339。
  const moduleLike: { exports: Record<string, any> } = { exports: {} };
  const { code } = transformFileSync(path.join(__dirname, file), {
    babelrc: false,
    presets: ['@babel/preset-react'],
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });

  function localRequire(request: string) {
    return stubs[request] || require(request);
  }

  new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, localRequire);
  return moduleLike.exports;
}

const { WrapCom } = requireEsm('style.jsx', {
  'src/utils/common': { browserIsMobile: () => false },
});
const sheet = new ServerStyleSheet();

const markup = ReactDOMServer.renderToStaticMarkup(
  sheet.collectStyles(React.createElement(WrapCom, null, React.createElement('div', { className: 'loginBox' }))),
);

const css = sheet.getStyleTags();
const componentClass = markup
  .match(/class="([^"]+)"/)[1]
  .split(' ')
  .pop();
const baseWrapRule = css.match(new RegExp(`\\.${componentClass}\\{([^}]*)\\}`));
const baseLoginBoxRule = css.match(new RegExp(`\\.${componentClass} \\.loginBox\\{([^}]*)\\}`));
const baseLoginContainerRule = css.match(new RegExp(`\\.${componentClass} \\.loginBox \\.loginContainer\\{([^}]*)\\}`));

assert.ok(baseWrapRule, '应生成认证页公共 WrapCom 样式');
assert.ok(
  baseWrapRule[1].includes('radial-gradient(') && baseWrapRule[1].includes('var(--color-primary-transparent-light)'),
  '桌面端无自定义背景图时应渲染柔和语义氛围画布',
);
assert.ok(
  !/background-image:[^;]*!important/.test(baseWrapRule[1]),
  '氛围画布 background-image 不得带 !important，以免覆盖自定义背景图',
);

assert.ok(baseLoginBoxRule, '应生成认证页公共 loginBox 样式');
assert.ok(baseLoginBoxRule[1].includes('flex:1 0 auto'), '桌面端 loginBox 应占用 Footer 外的剩余高度');
assert.ok(baseLoginBoxRule[1].includes('min-height:auto'), '桌面端 loginBox 不应额外撑满整个页面');

assert.ok(baseLoginContainerRule, '应生成认证页公共 loginContainer 样式');
assert.ok(baseLoginContainerRule[1].includes('min-height:440px'), 'loginContainer 最小高度应收敛为 440px');
assert.ok(!baseLoginContainerRule[1].includes('min-height:540px'), 'loginContainer 不应再强行撑高至 540px');
assert.ok(baseLoginContainerRule[1].includes('border-radius:var(--radius-xl)'), 'loginContainer 应使用 --radius-xl 圆角');
assert.ok(baseLoginContainerRule[1].includes('box-shadow:var(--shadow-xl)'), 'loginContainer 应使用 --shadow-xl 层次阴影');

assert.ok(
  !css.includes(`.${componentClass} .loginBox .loginContainer .titleHeader .title span{`),
  '应移除 .titleHeader .title span 下方陈旧的 8px × 3px 短横线装饰',
);

const mobileMediaIndex = css.search(/@media[^{]*max-width:\s*600px/);
const mobileCss = css.slice(mobileMediaIndex);
const mobileLoginBoxRule = mobileCss.match(new RegExp(`\\.${componentClass} \\.loginBox\\{([^}]*)\\}`));

assert.ok(mobileMediaIndex >= 0, '应生成认证页移动端媒体查询');
assert.ok(mobileLoginBoxRule, '应生成认证页移动端 loginBox 样式');
assert.ok(mobileLoginBoxRule[1].includes('flex:1 0 auto'), '移动端 loginBox 应将 Footer 保持在页面底部');

// 跨端与 Chrome 103 护栏：AuthService 严禁导入 desktopModern 或使用未降级的现代 CSS 特性，且登录页不再残留位图复选框
for (const relFile of ['style.ts', 'login/style.ts', 'login/Container.tsx']) {
  const source = fs.readFileSync(path.join(__dirname, relFile), 'utf8');
  assert.strictEqual(/desktopModern/.test(source), false, `${relFile} 严禁导入 desktopModern`);
  assert.strictEqual(
    /\b(?:color-mix|oklch)\s*\(|:has\s*\(|@property\b/.test(source),
    false,
    `${relFile} 严禁使用 Chrome 103 不兼容语法`,
  );
}

const loginStyleSource = fs.readFileSync(path.join(__dirname, 'login/style.ts'), 'utf8');
assert.strictEqual(/checkedIcon\.png|unCheckedIcon\.png/.test(loginStyleSource), false, 'login/style.ts 不应再导入位图复选框图标');
assert.strictEqual(/\.(?:unCheckedIcon|checkedIcon)\b/.test(loginStyleSource), false, 'login/style.ts 不应再残留旧位图复选框样式');

console.log('AuthService style tests passed');
