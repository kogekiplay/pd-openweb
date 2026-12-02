const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { mock }: typeof import('node:test') = require('node:test');
require('../../../../../scripts/spec-harness.ts');

function mockGroup(contentHeight: number) {
  const style = { height: '0px', transitionProperty: 'height', transitionDuration: '200ms' };
  const startHeights: string[] = [];
  const group = {
    hidden: true,
    style,
    contentHeight,
    renderedHeight: undefined as number | undefined,
    get scrollHeight() {
      return this.hidden ? 0 : Math.max(this.contentHeight, Number.parseFloat(style.height) || 0);
    },
    get offsetHeight() {
      assert.equal(style.transitionProperty, 'none');
      startHeights.push(style.height);
      return Math.round(Number.parseFloat(style.height));
    },
    getBoundingClientRect() {
      return {
        height:
          this.renderedHeight ??
          (this.hidden ? 0 : style.height === '' ? this.contentHeight : Number.parseFloat(style.height)),
      };
    },
  };
  return { group, startHeights };
}

const { animateGroupHeight }: {
  animateGroupHeight(group: ReturnType<typeof mockGroup>['group'], expanded: boolean): (() => void) | undefined;
} = require('./useGroupHeight.ts');

mock.timers.enable({ apis: ['setTimeout'] });
try {
  for (const rowHeight of [28, 34, 40, 44]) {
    const { group, startHeights } = mockGroup(rowHeight * 12);
    animateGroupHeight(group, true);
    assert.equal(group.hidden, false);
    assert.equal(group.style.height, `${rowHeight * 12}px`);
    assert.equal(group.style.transitionDuration, '300ms');
    mock.timers.tick(299);
    assert.equal(group.style.height, `${rowHeight * 12}px`);
    mock.timers.tick(1);
    assert.equal(group.style.height, '');

    group.contentHeight = 34 * 11;
    assert.equal(group.getBoundingClientRect().height, group.contentHeight);
    animateGroupHeight(group, false);
    assert.deepEqual(startHeights, ['0px', `${group.contentHeight}px`]);
    assert.equal(group.hidden, false);
    assert.equal(group.style.height, '0px');
    mock.timers.tick(300);
    assert.equal(group.hidden, true);
  }

  const { group, startHeights } = mockGroup(480);
  const stopOpening = animateGroupHeight(group, true);
  assert.ok(stopOpening);
  mock.timers.tick(100);
  group.renderedHeight = 128.5;
  stopOpening();
  const stopClosing = animateGroupHeight(group, false);
  assert.ok(stopClosing);
  mock.timers.tick(100);
  group.renderedHeight = 100.5;
  group.contentHeight = 56;
  stopClosing();
  animateGroupHeight(group, true);
  assert.deepEqual(startHeights, ['0px', '128.5px', '100.5px']);
  assert.equal(group.style.height, '56px');
  mock.timers.tick(200);
  assert.equal(group.hidden, false);
  assert.equal(group.style.height, '56px');
  mock.timers.tick(100);
  assert.equal(group.style.height, '');

  const empty = mockGroup(0).group;
  assert.equal(animateGroupHeight(empty, true), undefined);
  assert.equal(empty.style.height, '');
  assert.equal(empty.hidden, false);
  assert.equal(animateGroupHeight(empty, false), undefined);
  assert.equal(empty.hidden, true);
} finally {
  mock.timers.reset();
}

console.log('PASS 分组实测高度、过渡后恢复自然高度、快速反向和空分组');
