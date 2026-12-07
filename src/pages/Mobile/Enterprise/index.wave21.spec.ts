import type { SpecHarness } from '../../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const compiledModule = { exports: {} };
const load = new Function('require', 'module', 'exports', compiled.code);
function loadComponent<T>(stubs: Record<string, unknown>): T {
  load(
    (request: string): unknown => {
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/\.(css|less)$/.test(request)) return {};
      return require(request);
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports as T;
}

type CardData = { user: { fullname: string; companyName?: string } | null } | null;
type ElementNode = { type: unknown; props: { children?: unknown } };
type Card = { state: { loading: boolean }; handleChangeVisible(): void; render(): unknown };
const request = () => deferred<CardData>();
const requests: ReturnType<typeof request>[] = [];
const { default: Enterprise } = loadComponent<{ default: new (props: object) => { state: object; render(): unknown } }>(
  {
    'antd-mobile': {},
    'ming-ui': {},
    'styled-components': { div: () => 'section' },
    '../components/Back': {},
    'src/utils/common': {},
    'src/utils/project': { getCurrentProject: () => ({ projectId: 'p' }) },
    'src/pages/Personal/common': { USER_STATUS: { UNAUDITED: 0 } },
    'src/api/account': {
      getUserCard() {
        const pending = request();
        requests.push(pending);
        return pending.promise;
      },
    },
  },
);
Reflect.set(globalThis, '_l', (text: string) => text);
Reflect.set(globalThis, 'localStorage', { getItem: () => 'p' });
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

function findCard(value: unknown): ElementNode | undefined {
  if (Array.isArray(value)) {
    for (const child of value) {
      const found = findCard(child);
      if (found) return found;
    }
  } else if (value && typeof value === 'object' && 'type' in value && 'props' in value) {
    const node = value as ElementNode;
    if (typeof node.type === 'function' && typeof node.type.prototype?.getUserCard === 'function') return node;
    return findCard(node.props.children);
  }
  return undefined;
}

async function main() {
  const enterprise = new Enterprise({});
  Object.assign(enterprise.state, { loading: false, projectList: [{ projectId: 'p', userStatus: 0 }] });
  const card = findCard(enterprise.render());
  assert.ok(card);
  const Card = card.type as new (props: object) => Card;
  const component = new Card(card.props);
  Object.assign(component, {
    setState(patch: Record<string, unknown>, done?: () => void) {
      Object.assign(component.state, patch);
      done?.();
    },
  });
  component.handleChangeVisible();
  requests[0]!.resolve(null);
  await tick();
  assert.equal(component.state.loading, false);
  assert.doesNotThrow(() => component.render());

  component.handleChangeVisible();
  component.handleChangeVisible();
  requests[1]!.resolve({ user: null });
  await tick();
  assert.equal(component.state.loading, false);
  assert.doesNotThrow(() => component.render());

  component.handleChangeVisible();
  component.handleChangeVisible();
  requests[2]!.reject(new Error('card unavailable'));
  await tick();
  assert.equal(component.state.loading, false);
  assert.doesNotThrow(() => component.render());

  component.handleChangeVisible();
  component.handleChangeVisible();
  requests[3]!.resolve({ user: { fullname: 'Ada Fixture', companyName: 'Fixture Company' } });
  await tick();
  assert.equal(component.state.loading, false);
  const rendered = JSON.stringify(component.render());
  assert.match(rendered, /Ada Fixture/);
  assert.match(rendered, /Fixture Company/);
  assert.equal(rendered.match(/未填写/g)?.length, 2);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
