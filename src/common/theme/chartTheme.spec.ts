const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { resolve }: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { readability, TinyColor }: typeof import('@ctrl/tinycolor') = require('@ctrl/tinycolor');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  isChartDarkMode,
  resolveChartCanvasBackground,
  resolveChartThemeTokens,
  resolveChartTooltipDomStyles,
  subscribeChartThemeChange,
} = require('./chartTheme.ts');

const darkScheme = '(prefers-color-scheme: dark)';
type TooltipElement = import('happy-dom').HTMLElement;

test('chart theme is safe without browser globals', () => {
  assert.equal(isChartDarkMode(), false);
  assert.equal(isChartDarkMode({ pageStyleType: 'dark', isThumbnail: true }), false);
  assert.doesNotThrow(subscribeChartThemeChange(() => assert.fail('SSR must not notify')));
});

function setupBrowser(t: import('node:test').TestContext) {
  const browser = new Window();
  const { document } = browser;
  const media = Object.assign(new browser.EventTarget(), { matches: false });
  const matchMedia = t.mock.method(browser, 'matchMedia', (_query: string) => media);
  const frames = new Map<number, () => void>();
  let nextFrame = 0;
  t.mock.method(browser, 'requestAnimationFrame', (callback: () => void) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  t.mock.method(browser, 'cancelAnimationFrame', (id: number) => frames.delete(id));
  const globals = { window: browser, document, MutationObserver: browser.MutationObserver };
  Object.assign(globalThis, globals);
  t.after(async () => {
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
    await browser.happyDOM.close();
  });
  return {
    browser,
    document,
    frames,
    matchMedia,
    media,
    flushFrames() {
      const callbacks = [...frames.values()];
      frames.clear();
      for (const callback of callbacks) callback();
    },
  };
}

test('chart mode reads dark thumbnails, root and body theme, and system preference', t => {
  const { browser, document, media, matchMedia } = setupBrowser(t);
  assert.equal(isChartDarkMode(), false);
  assert.equal(isChartDarkMode({ pageStyleType: 'dark', isThumbnail: false }), false);
  assert.equal(isChartDarkMode({ pageStyleType: 'dark', isThumbnail: true }), true);
  assert.equal(matchMedia.mock.callCount(), 0);

  Reflect.set(browser, 'themeMode', 'light');
  document.documentElement.setAttribute('data-theme', 'dark');
  assert.equal(isChartDarkMode(), true);
  document.documentElement.setAttribute('data-theme', 'light');
  document.body.setAttribute('data-theme', 'dark');
  assert.equal(isChartDarkMode(), true);
  document.body.removeAttribute('data-theme');

  Reflect.set(browser, 'themeMode', 'dark');
  assert.equal(isChartDarkMode(), true);
  Reflect.set(browser, 'themeMode', 'system');
  assert.equal(isChartDarkMode(), false);
  media.matches = true;
  assert.equal(isChartDarkMode(), true);
  assert.deepEqual(matchMedia.mock.calls.at(-1)?.arguments, [darkScheme]);
  Reflect.set(browser, 'matchMedia', undefined);
  assert.equal(isChartDarkMode(), false);
});

test('canvas stays transparent unless a custom widget background is supplied', () => {
  for (const isDark of [false, true]) {
    for (const widgetBgColor of [undefined, '', '  ', 'transparent', ' Transparent ']) {
      assert.equal(resolveChartCanvasBackground({ isDark, widgetBgColor }), 'transparent');
    }
  }
  const widgetBgColor = 'rgba(38, 44, 60, 0.8)';
  assert.equal(resolveChartCanvasBackground({ isDark: false, widgetBgColor }), widgetBgColor);
});

test('tooltip tokens use the computed skin and maintain readable text on dark and custom surfaces', t => {
  const { document } = setupBrowser(t);
  const root = document.documentElement;
  root.style.setProperty('--pd-surface-bg', '#fcfbf8');
  root.style.setProperty('--pd-elevated-bg', '#fffefb');
  root.style.setProperty('--color-text-primary', '#231c17');
  root.style.setProperty('--color-text-secondary', '#52463d');
  root.style.setProperty('--pd-border-hairline', '#ddd8d1');
  root.style.setProperty('--pd-font-sans', 'Inter, sans-serif');
  root.style.setProperty('--radius-md', '8px');
  root.style.setProperty('--shadow-lg', '0 4px 16px rgb(0 0 0 / 10%)');
  const warm = resolveChartThemeTokens({ isDark: false });
  assert.equal(warm.background, 'transparent');
  assert.equal(warm.axisLabelColor, '#52463d');
  assert.equal(warm.legendTextColor, '#52463d');
  assert.equal(warm.gridLineColor, '#ddd8d1');
  assert.equal(warm.fontFamily, 'Inter, sans-serif');
  assert.deepEqual(warm.tooltipDomStyles['g2-tooltip'], {
    backgroundColor: '#fffefb',
    color: '#231c17',
    border: '1px solid #ddd8d1',
    borderRadius: '8px',
    boxShadow: '0 4px 16px rgb(0 0 0 / 10%)',
    fontFamily: 'Inter, sans-serif',
    opacity: 1,
  });

  // A dark thumbnail can be embedded on a light page without using the light palette.
  const dark = resolveChartTooltipDomStyles({ isDark: true });
  const { color, backgroundColor, fontFamily } = dark['g2-tooltip'];
  assert.ok(new TinyColor(backgroundColor).isDark());
  assert.ok(readability(color, backgroundColor) >= 4.5);
  assert.deepEqual(dark['g2-tooltip-title'], { color, fontFamily });
  assert.deepEqual(dark['g2-tooltip-list-item'], { color, fontFamily });

  const widgetBgColor = '#ece7e3';
  const custom = resolveChartTooltipDomStyles({ isDark: true, widgetBgColor })['g2-tooltip'];
  assert.equal(custom.backgroundColor, widgetBgColor);
  assert.ok(readability(custom.color, custom.backgroundColor) >= 4.5);
  const darkWidget = resolveChartThemeTokens({ isDark: false, widgetBgColor: '#1c2232' });
  assert.ok(readability(darkWidget.textPrimary, darkWidget.background) >= 4.5);
  assert.ok(readability(darkWidget.textSecondary, darkWidget.background) >= 4.5);
});

test('root and body changes and system media changes share one notification per frame', async t => {
  const { browser, document, media, frames, flushFrames } = setupBrowser(t);
  const disconnect = t.mock.method(browser.MutationObserver.prototype, 'disconnect');
  const removeMediaListener = t.mock.method(media, 'removeEventListener');
  const observedModes: boolean[] = [];
  const unsubscribe = subscribeChartThemeChange(() => observedModes.push(isChartDarkMode()));
  const anotherListener = t.mock.fn();
  const unsubscribeOther = subscribeChartThemeChange(anotherListener);
  t.after(unsubscribe);
  t.after(unsubscribeOther);

  const root = document.documentElement;
  root.setAttribute('data-pd-skin', 'warm-paper');
  root.setAttribute('data-pd-desktop', '1');
  root.setAttribute('data-theme', 'light');
  document.body.setAttribute('data-theme', 'dark');
  media.dispatchEvent(new browser.Event('change'));
  await browser.happyDOM.waitUntilComplete();
  assert.equal(frames.size, 1);
  assert.deepEqual(observedModes, []);
  flushFrames();
  assert.deepEqual(observedModes, [true]);
  assert.equal(anotherListener.mock.callCount(), 1);

  unsubscribeOther();
  document.body.removeAttribute('data-theme');
  await browser.happyDOM.waitUntilComplete();
  assert.equal(frames.size, 1);
  flushFrames();
  assert.deepEqual(observedModes, [true, false]);
  assert.equal(anotherListener.mock.callCount(), 1);
  assert.equal(disconnect.mock.callCount(), 0);

  Reflect.set(browser, 'themeMode', 'system');
  media.matches = true;
  media.dispatchEvent(new browser.Event('change'));
  assert.equal(frames.size, 1);
  flushFrames();
  assert.deepEqual(observedModes, [true, false, true]);

  root.setAttribute('data-theme', 'dark');
  await browser.happyDOM.waitUntilComplete();
  assert.equal(frames.size, 1);
  unsubscribe();
  assert.equal(disconnect.mock.callCount(), 1);
  assert.equal(removeMediaListener.mock.calls[0]?.arguments[0], 'change');
  assert.equal(frames.size, 0);
  root.setAttribute('data-pd-skin', 'deep-space');
  media.dispatchEvent(new browser.Event('change'));
  await browser.happyDOM.waitUntilComplete();
  assert.equal(frames.size, 0);
  assert.deepEqual(observedModes, [true, false, true]);
});

test('mounted G2Plot updates its axis and tooltip while keeping the configured series colors', async t => {
  const { browser, document, flushFrames } = setupBrowser(t);
  const globals = {
    self: browser,
    HTMLElement: browser.HTMLElement,
    HTMLCanvasElement: browser.HTMLCanvasElement,
    SVGElement: browser.SVGElement,
    Element: browser.Element,
    Node: browser.Node,
    Worker: class {},
    getComputedStyle: browser.getComputedStyle.bind(browser),
    devicePixelRatio: 1,
    requestAnimationFrame: browser.requestAnimationFrame.bind(browser),
    cancelAnimationFrame: browser.cancelAnimationFrame.bind(browser),
  };
  Object.assign(globalThis, globals);
  t.after(() => Object.keys(globals).forEach(key => Reflect.deleteProperty(globalThis, key)));
  // The SVG renderer only needs Canvas to measure axis labels in this DOM test.
  t.mock.method(browser.HTMLCanvasElement.prototype, 'getContext', () => ({
    save() {},
    restore() {},
    measureText: (text: string) => ({ width: text.length * 7 }),
  }));

  const { Line }: typeof import('@antv/g2plot') = require('@antv/g2plot');
  const container = document.createElement('div');
  document.body.appendChild(container);
  const data = [
    { name: 'A', value: 2, category: 'First' },
    { name: 'B', value: 4, category: 'First' },
    { name: 'A', value: 1, category: 'Second' },
    { name: 'B', value: 3, category: 'Second' },
  ];
  const color = ['#d15038', '#c48c1c'];
  const getPlotOptions = () => {
    const tokens = resolveChartThemeTokens({ isDark: isChartDarkMode() });
    return { theme: tokens.plotTheme, tooltip: { domStyles: tokens.tooltipDomStyles } };
  };
  const chart = new Line(container, {
    ...getPlotOptions(),
    data,
    xField: 'name',
    yField: 'value',
    seriesField: 'category',
    color,
    renderer: 'svg',
    width: 320,
    height: 240,
    autoFit: false,
    animation: false,
  });
  chart.render();
  const update = t.mock.method(chart, 'update');
  const unsubscribe = subscribeChartThemeChange(() => chart.update(getPlotOptions()));
  try {
    assert.ok(container.querySelector('svg'));
    const initialTheme = chart.chart.getTheme();
    const firstDatum = data[0];
    chart.chart.showTooltip(chart.chart.getXY(firstDatum));
    const lightBackground = container.querySelector<TooltipElement>('.g2-tooltip')?.style.backgroundColor;
    assert.ok(lightBackground);
    assert.equal(initialTheme.background, 'transparent');
    for (const seriesColor of color) assert.ok(container.querySelector(`svg [stroke="${seriesColor}"]`));

    document.documentElement.style.setProperty('--pd-elevated-bg', '#fffefb');
    document.documentElement.setAttribute('data-pd-skin', 'warm-paper');
    await browser.happyDOM.waitUntilComplete();
    flushFrames();
    assert.equal(update.mock.callCount(), 1);
    chart.chart.showTooltip(chart.chart.getXY(firstDatum));
    assert.equal(container.querySelector<TooltipElement>('.g2-tooltip')?.style.backgroundColor, '#fffefb');

    document.documentElement.style.setProperty('--pd-elevated-bg', '#1f242f');
    document.documentElement.setAttribute('data-theme', 'dark');
    await browser.happyDOM.waitUntilComplete();
    flushFrames();
    assert.equal(update.mock.callCount(), 2);
    const darkTheme = chart.chart.getTheme();
    assert.equal(darkTheme.background, 'transparent');
    assert.notEqual(
      darkTheme.components.axis.common.label.style.fill,
      initialTheme.components.axis.common.label.style.fill,
    );
    for (const seriesColor of color) assert.ok(container.querySelector(`svg [stroke="${seriesColor}"]`));
    chart.chart.showTooltip(chart.chart.getXY(firstDatum));
    const tooltip = container.querySelector<TooltipElement>('.g2-tooltip');
    assert.ok(tooltip);
    assert.match(tooltip.textContent ?? '', /First/);
    assert.notEqual(tooltip.style.backgroundColor, lightBackground);
    assert.ok(new TinyColor(tooltip.style.backgroundColor).isDark());
    assert.ok(readability(tooltip.style.color, tooltip.style.backgroundColor) >= 4.5);
    assert.equal(tooltip.querySelector<TooltipElement>('.g2-tooltip-title')?.style.color, tooltip.style.color);
    assert.equal(tooltip.querySelector<TooltipElement>('.g2-tooltip-list-item')?.style.color, tooltip.style.color);
  } finally {
    unsubscribe();
    chart.destroy();
  }
  document.documentElement.removeAttribute('data-theme');
  await browser.happyDOM.waitUntilComplete();
  flushFrames();
  assert.equal(update.mock.callCount(), 2);
});

test('all 16 chart sources use the shared mode and remove the old white canvas patch', () => {
  const chartFiles = [
    'BarChart',
    'LineChart',
    'PieChart',
    'DualAxes',
    'FunnelChart',
    'RadarChart',
    'ScatterChart',
    'BidirectionalBarChart',
    'WordCloudChart',
    'GaugeChart',
    'ProgressChart',
    'NumberChart',
    'TopChart',
    'CountryLayer',
    'WorldMap',
  ].map(name => `Statistics/Charts/${name}.tsx`);
  chartFiles.push('Admin/app/useAnalytics/components/LineChart/index.tsx');
  for (const file of chartFiles) {
    const source = readFileSync(resolve(__dirname, '../../pages', file), 'utf8');
    assert.match(source, /isChartDarkMode\(\{ pageStyleType, isThumbnail \}\)/, file);
    assert.match(source, /subscribeChartThemeChange\(/, file);
    assert.match(source, /this\.unsubscribeChartTheme\?\.\(\)/, file);
    assert.doesNotMatch(source, /window\.themeMode\s*===\s*['"]dark['"]/, file);
    assert.doesNotMatch(source, /#ffffffcc/i, file);
  }
});
