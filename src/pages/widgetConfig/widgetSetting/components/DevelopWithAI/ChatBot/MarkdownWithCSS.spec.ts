const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { readability, TinyColor } = require('@ctrl/tinycolor') as typeof import('@ctrl/tinycolor');

const root = path.resolve(__dirname, '../../../../../../..');
const markdownCss = fs.readFileSync(path.resolve(__dirname, 'MarkdownWithCSS.ts'), 'utf8');
const defaultTheme = fs.readFileSync(path.join(root, 'src/common/mdcss/themes/theme-default.less'), 'utf8');
const darkTheme = fs.readFileSync(path.join(root, 'src/common/mdcss/themes/theme-dark.less'), 'utf8');

function extractVar(css: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`${escaped}\\s*:\\s*([^;]+);`).exec(css);
  assert.ok(match, `缺少主题变量 ${name}`);
  return match[1].trim();
}

// 1. MarkdownWithCSS 的 mark 与 a 必须走主题语义变量，零硬编码高亮/链接色，零 Chrome 103 禁用语法
assert.match(
  markdownCss,
  /\bmark\s*\{\s*background-color:\s*var\(--color-warning-bg\);\s*color:\s*var\(--color-text-primary\);\s*\}/,
);
assert.match(markdownCss, /\ba\s*\{\s*background-color:\s*transparent;\s*color:\s*var\(--color-link\);/);
assert.doesNotMatch(markdownCss, /#fff8c5/i, 'mark 不得残留浅色硬编码背景');
assert.doesNotMatch(markdownCss, /#0969da/i, '链接与焦点环不得残留 GitHub 浅色硬编码蓝');
assert.doesNotMatch(markdownCss, /\bcolor-scheme\s*:\s*light\b/i, '不得写死 color-scheme: light');
assert.doesNotMatch(markdownCss, /\b(?:color-mix|oklch|oklab)\s*\(/i, '禁止使用 Chrome 103 不兼容的色彩函数');

// 2. 验证明暗四套皮肤与系统主题下 <mark> 与 <a> 均满足 WCAG AA (>= 4.5:1)
const lightWarnBg = extractVar(defaultTheme, '--color-warning-bg');
const darkWarnBg = extractVar(darkTheme, '--color-warning-bg');
const lightLink = extractVar(defaultTheme, '--color-link');
const darkLink = extractVar(darkTheme, '--color-link');

const matrices = [
  {
    name: 'system-light',
    surfaces: ['#ffffff', '#fafafa'],
    text: extractVar(defaultTheme, '--color-text-primary'),
    warnBg: lightWarnBg,
    link: lightLink,
  },
  {
    name: 'pure-minimal',
    surfaces: ['#ffffff', '#f7f8fa'],
    text: '#111827',
    warnBg: lightWarnBg,
    link: lightLink,
  },
  {
    name: 'warm-paper',
    surfaces: ['#fcfbf8', '#f5f2ec', '#fffefb'],
    text: '#2f241b',
    warnBg: lightWarnBg,
    link: lightLink,
  },
  {
    name: 'system-dark',
    surfaces: ['#161616', '#090909', '#222222'],
    text: extractVar(darkTheme, '--color-text-primary'),
    warnBg: darkWarnBg,
    link: darkLink,
  },
  {
    name: 'deep-space',
    surfaces: ['#11141a', '#0b0d11', '#1f242f'],
    text: '#eef2f7',
    warnBg: darkWarnBg,
    link: darkLink,
  },
] as const;

for (const theme of matrices) {
  for (const surface of theme.surfaces) {
    const blendedMarkBg = new TinyColor(theme.warnBg).onBackground(surface);
    const markRatio = readability(theme.text, blendedMarkBg);
    assert.ok(markRatio >= 4.5, `${theme.name}(${surface}) <mark> 对比度 ${markRatio.toFixed(2)} < 4.5`);

    const linkRatio = readability(theme.link, surface);
    assert.ok(linkRatio >= 4.5, `${theme.name}(${surface}) <a> 对比度 ${linkRatio.toFixed(2)} < 4.5`);
  }
}

console.log('MarkdownWithCSS.spec: 主题变量契约与五套明暗皮肤 WCAG AA 对比度断言全部通过');
