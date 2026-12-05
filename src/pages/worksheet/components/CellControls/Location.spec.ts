process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/Location.tsx`)?.code;
assert.ok(code?.includes("import('ming-ui/components/amap/MDMap')"));

const browser = new Window();
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

test('keeps the address visible, loads and focuses the map on first edit, and validates a changed address', async () => {
  let loads = 0;
  const changes: unknown[] = [];
  const target = { exports: {} };
  const SelectedLocation = { lng: 1, lat: 2, address: '新地址', name: '标记' };
  const Map = ({ onAddressChange }: { onAddressChange: (value: typeof SelectedLocation) => void }) =>
    React.createElement('input', { id: 'map-search', autoFocus: true, onClick: () => onAddressChange(SelectedLocation) });
  const Cell = ({ children, onIconClick }: { children: import('react').ReactNode; onIconClick: () => void }) =>
    React.createElement('div', null, children, React.createElement('button', { id: 'edit-location', onClick: onIconClick }));
  new Function('exports', 'require', 'loadMap', code!.replace("import('ming-ui/components/amap/MDMap')", 'loadMap()'))(
    target.exports, (request: string) => {
      if (request === '../EditableCellCon') return Cell;
      if (request === 'src/utils/common') return { browserIsMobile: () => false };
      return require(request);
    }, () => { loads++; return Promise.resolve({ default: Map }); },
  );
  const cell = { value: JSON.stringify({ title: '办公室', address: '旧地址', x: 0, y: 0 }), advancedSetting: {} };
  type Props = {
    cell: typeof cell; editable: boolean; isediting: boolean;
    updateEditingStatus: (status: boolean) => void; updateCell: (value: object) => void; onValidate: (value: string) => void;
  };
  const Location = (target.exports as { default: import('react').ComponentType<Props> }).default;
  function Controller() {
    const [editing, setEditing] = React.useState(false);
    return React.createElement(Location, {
      cell, editable: true, isediting: editing, updateEditingStatus: setEditing,
      updateCell: value => { changes.push(value); }, onValidate: value => { changes.push(value); },
    });
  }
  const container = browser.document.createElement('div');
  browser.document.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);
  await React.act(async () => root.render(React.createElement(Controller)));
  assert.match(container.textContent, /办公室 旧地址/);
  assert.equal(loads, 0);
  await React.act(async () => container.querySelector<import('happy-dom').HTMLElement>('#edit-location')!.click());
  assert.equal(loads, 1);
  const search = container.querySelector<import('happy-dom').HTMLElement>('#map-search')!;
  assert.equal(browser.document.activeElement, search);
  await React.act(async () => search.click());
  const value = JSON.stringify({ x: 1, y: 2, address: '新地址', title: '标记' });
  assert.deepEqual(changes, [{ value }, value]);
  assert.equal(container.querySelector('#map-search'), null);
  await React.act(async () => root.unmount());
  container.remove();
});
