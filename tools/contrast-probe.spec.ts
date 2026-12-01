const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const { join }: typeof import('node:path') = require('node:path');
const { runInNewContext }: typeof import('node:vm') = require('node:vm');
const { captureContrast: contrastProbe }: typeof import('./contrast-probe.ts') = require('./contrast-probe.ts');

function sample(text: string, fontSize: string, fontWeight: number, color = 'rgb(22, 119, 255)') {
  return {
    className: '',
    tagName: 'SPAN',
    childNodes: [{ nodeType: 3, textContent: text }],
    getBoundingClientRect: () => ({ width: 100, height: 30 }),
    style: {
      color,
      backgroundColor: 'rgb(255, 255, 255)',
      backgroundImage: 'none',
      display: 'inline',
      visibility: 'visible',
      opacity: '1',
      fontSize,
      fontWeight: String(fontWeight),
    },
  };
}

const elements = [
  sample('14px bold', '14px', 700),
  sample('18.66px normal', '18.66px', 400),
  sample('23.99px normal', '23.99px', 400),
  sample('18.65px w600', '18.65px', 600),
  sample('24px normal', '24px', 400),
  sample('18.67px bold', '18.67px', 700),
  sample('18.66px w600', '18.66px', 600),
  sample('20px w600', '20px', 600),
  sample('18.66px w699', '18.66px', 699),
  sample('18.66px w700', '18.66px', 700),
  sample('24px faint', '24px', 400, 'rgb(170, 170, 170)'),
  sample('18.67px faint', '18.67px', 700, 'rgb(170, 170, 170)'),
];
const browser = {
  document: { querySelectorAll: () => elements, documentElement: {} },
  window: { getComputedStyle: (element: ReturnType<typeof sample>) => element.style },
};

// Each VM provides only browser globals, mirroring page.evaluate serialization.
const hits: ReturnType<typeof contrastProbe> = runInNewContext(`(${contrastProbe.toString()})()`, browser);
assert.deepEqual(
  Array.from(hits, hit => [hit.字, hit.需要, hit.比]),
  [
    ['24px faint', 3, 2.32],
    ['18.67px faint', 3, 2.32],
    ['14px bold', 4.5, 4.1],
    ['18.66px normal', 4.5, 4.1],
    ['23.99px normal', 4.5, 4.1],
    ['18.65px w600', 4.5, 4.1],
    ['18.66px w600', 4.5, 4.1],
    ['20px w600', 4.5, 4.1],
    ['18.66px w699', 4.5, 4.1],
  ],
);
console.log('PASS #1677ff on white fails at 14px bold and 18.66px normal, passes at 24px normal and 18.67px bold');
console.log('PASS #1677ff on white fails at 20px weight 600 (requires 4.5), passes at 18.67px weight 700 (requires 3)');
console.log('PASS contrastProbe.toString() executes in an isolated browser-like context');

const payload = execFileSync(process.execPath, [join(__dirname, 'capture-contrast.ts')], { encoding: 'utf8' });
const summary = runInNewContext(payload, { ...browser, location: { pathname: '/' } });
assert.equal(summary.低对比总数, hits.length);
console.log('PASS capture-contrast.ts still emits an executable browser console payload');
