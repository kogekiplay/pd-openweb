const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  buildDesktopPrefsSessionKey,
  buildDesktopPrefsStorageKey,
  clearDesktopPrefsSessionHint,
  CURRENT_DESKTOP_PREFS_VERSION,
  DEFAULT_DESKTOP_PREFS,
  normalizeDesktopPrefs,
  notifyDesktopPrefsChanged,
  readDesktopPrefs,
  resolveEffectiveDesktopSkin,
  resolvePreferredThemeModeForSkin,
  subscribeDesktopPrefs,
  writeDesktopPrefs,
}: typeof import('./preferences') = require('./preferences.ts');

assert.equal(CURRENT_DESKTOP_PREFS_VERSION, 2);
assert.deepEqual(DEFAULT_DESKTOP_PREFS, {
  version: 2,
  skin: 'auto',
  density: 'default',
  radius: 'default',
  motion: 'full',
});
const warm = {
  ...DEFAULT_DESKTOP_PREFS,
  skin: 'warm-paper',
  density: 'compact',
  radius: 'sharp',
  motion: 'reduced',
} as const;
const frost = normalizeDesktopPrefs({ version: 2, skin: 'translucent-frost', density: 'comfortable', radius: 'rounded' });
assert.deepEqual(normalizeDesktopPrefs(JSON.stringify(warm)), warm);
assert.deepEqual(normalizeDesktopPrefs({ skin: 'warm-paper', density: 'huge', radius: false, motion: 'none' }), {
  ...DEFAULT_DESKTOP_PREFS,
  skin: 'translucent-frost',
});
for (const invalid of ['{', 'null', '[]', 42, false, { version: 3, skin: 'warm-paper' }, { version: '2' }]) {
  assert.deepEqual(normalizeDesktopPrefs(invalid), DEFAULT_DESKTOP_PREFS);
}
for (const [skin, light, dark, preferred] of [
  ['auto', 'translucent-frost', 'translucent-frost', null],
  ['pure-minimal', 'pure-minimal', 'deep-space', 'light'],
  ['deep-space', 'translucent-frost', 'deep-space', 'dark'],
  ['warm-paper', 'warm-paper', 'deep-space', 'light'],
  ['translucent-frost', 'translucent-frost', 'translucent-frost', null],
] as const) {
  assert.equal(resolveEffectiveDesktopSkin('light', skin), light);
  assert.equal(resolveEffectiveDesktopSkin('dark', skin), dark);
  for (const mode of ['light', 'dark'] as const) {
    assert.equal(resolvePreferredThemeModeForSkin(skin, mode), preferred ?? mode);
  }
}
assert.equal(resolveEffectiveDesktopSkin('light'), 'translucent-frost');
assert.equal(resolveEffectiveDesktopSkin('dark'), 'translucent-frost');
assert.equal(buildDesktopPrefsStorageKey(), null);
assert.equal(buildDesktopPrefsStorageKey({ accountId: ' ' }), null);
assert.equal(buildDesktopPrefsStorageKey({ subPath: ' /Hap/ ', accountId: 'A' }), 'pd_desktop_prefs_v1:/hap:A');
assert.equal(buildDesktopPrefsSessionKey(), 'pd_desktop_prefs_session_v1:/');
assert.equal(buildDesktopPrefsSessionKey('hap///'), 'pd_desktop_prefs_session_v1:/hap');

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

const local = memoryStorage();
const session = memoryStorage();
const storageNames = ['localStorage', 'sessionStorage'] as const;
const originalStorage = storageNames.map(name => Object.getOwnPropertyDescriptor(globalThis, name));
const setStorage = (name: (typeof storageNames)[number], value: unknown) =>
  Object.defineProperty(globalThis, name, { configurable: true, value });

const a = { subPath: '/hap', accountId: 'A' };
const b = { subPath: '/hap', accountId: 'B' };
const other = { subPath: '/other', accountId: 'A' };
const anonymous = { subPath: '/hap' };
const hintKey = buildDesktopPrefsSessionKey(a.subPath);
const storedKeyA = buildDesktopPrefsStorageKey(a);
assert.ok(storedKeyA);
const notifications: unknown[] = [];
const unsubscribe = subscribeDesktopPrefs((prefs, scope) => notifications.push([prefs, scope]));
try {
  setStorage('localStorage', local);
  setStorage('sessionStorage', session);
  assert.deepEqual(readDesktopPrefs(anonymous), DEFAULT_DESKTOP_PREFS);
  assert.deepEqual(readDesktopPrefs(a), DEFAULT_DESKTOP_PREFS);
  assert.equal(local.getItem(storedKeyA), null);

  for (const [legacyVersion, legacySkin, migratedSkin] of [
    [1, 'auto', 'translucent-frost'],
    [1, 'pure-minimal', 'pure-minimal'],
    [1, 'deep-space', 'deep-space'],
    [1, 'translucent-frost', 'translucent-frost'],
    [undefined, 'warm-paper', 'translucent-frost'],
    [1, 'warm-paper', 'translucent-frost'],
  ] as const) {
    local.setItem(storedKeyA, JSON.stringify({ ...warm, version: legacyVersion, skin: legacySkin }));
    const migrated = { ...warm, skin: migratedSkin };
    assert.deepEqual(readDesktopPrefs(a), migrated);
    assert.equal(local.getItem(storedKeyA), JSON.stringify(migrated));
    assert.deepEqual(JSON.parse(session.values.get(hintKey) ?? '{}'), { ...migrated, accountId: 'A' });
  }

  const legacyWarm = JSON.stringify({ ...warm, version: 1 });
  const migratedWarm = { ...warm, skin: 'translucent-frost' };
  local.setItem(storedKeyA, legacyWarm);
  setStorage('localStorage', {
    ...local,
    setItem() {
      throw new Error('Storage is read-only');
    },
  });
  assert.deepEqual(readDesktopPrefs(a), migratedWarm);
  assert.equal(local.getItem(storedKeyA), legacyWarm);
  assert.deepEqual(JSON.parse(session.values.get(hintKey) ?? '{}'), { ...migratedWarm, accountId: 'A' });
  setStorage('localStorage', local);
  assert.deepEqual(readDesktopPrefs(a), migratedWarm);
  assert.equal(local.getItem(storedKeyA), JSON.stringify(migratedWarm));

  writeDesktopPrefs(warm, a);
  const switchedBack = JSON.stringify(warm, null, 2);
  assert.equal(local.getItem(storedKeyA), JSON.stringify(warm));
  local.setItem(storedKeyA, switchedBack);
  assert.deepEqual(readDesktopPrefs(a), warm);
  session.removeItem(hintKey);
  assert.deepEqual(readDesktopPrefs(a), warm);
  assert.equal(local.getItem(storedKeyA), switchedBack, '读取 v2 温润纸感时无需再次写入');
  assert.deepEqual(readDesktopPrefs(anonymous), DEFAULT_DESKTOP_PREFS);
  assert.deepEqual(JSON.parse(session.values.get(hintKey) ?? '{}'), { ...warm, accountId: 'A' });
  assert.deepEqual(readDesktopPrefs(b), DEFAULT_DESKTOP_PREFS);
  assert.deepEqual(readDesktopPrefs(anonymous), DEFAULT_DESKTOP_PREFS);
  assert.equal(JSON.parse(session.values.get(hintKey) ?? '{}').accountId, 'B');
  writeDesktopPrefs(frost, b);
  writeDesktopPrefs(frost, other);
  assert.deepEqual(readDesktopPrefs(other), frost);
  assert.deepEqual(readDesktopPrefs(b), frost);
  assert.deepEqual(readDesktopPrefs(a), warm);
  assert.deepEqual(readDesktopPrefs(anonymous), DEFAULT_DESKTOP_PREFS);
  assert.deepEqual(notifications, [
    [warm, a],
    [frost, b],
    [frost, other],
  ]);
  writeDesktopPrefs(frost, { accountId: 'B' });
  writeDesktopPrefs(warm, { accountId: 'A' });
  const rootHintKey = buildDesktopPrefsSessionKey();
  assert.equal(JSON.parse(session.values.get(rootHintKey) ?? '{}').accountId, 'A');
  assert.deepEqual(readDesktopPrefs(), DEFAULT_DESKTOP_PREFS);
  assert.deepEqual(readDesktopPrefs({ accountId: 'B' }), frost);
  assert.equal(JSON.parse(session.values.get(rootHintKey) ?? '{}').accountId, 'B');
  const localBeforeNotify = [...local.values];
  const hintsBeforeNotify = [...session.values];
  notifyDesktopPrefsChanged(warm, { accountId: 'B' });
  assert.deepEqual(notifications.at(-1), [warm, { accountId: 'B' }]);
  assert.deepEqual([...local.values], localBeforeNotify);
  assert.deepEqual([...session.values], hintsBeforeNotify);
  const future = JSON.stringify({ ...frost, version: 3 });
  local.setItem(storedKeyA, future);
  assert.deepEqual(readDesktopPrefs(a), warm);
  assert.equal(local.getItem(storedKeyA), future);
  local.setItem(storedKeyA, JSON.stringify(warm));

  clearDesktopPrefsSessionHint('/hap/');
  assert.deepEqual(readDesktopPrefs(anonymous), DEFAULT_DESKTOP_PREFS);
  assert.deepEqual(readDesktopPrefs(a), warm);
  assert.deepEqual(readDesktopPrefs({ subPath: '/other' }), DEFAULT_DESKTOP_PREFS);
  local.setItem(buildDesktopPrefsStorageKey(b) ?? '', '{broken');
  assert.deepEqual(readDesktopPrefs(b), DEFAULT_DESKTOP_PREFS);

  const expectedLocalSize = local.values.size;
  writeDesktopPrefs(frost, anonymous);
  assert.equal(local.values.size, expectedLocalSize);
  assert.deepEqual(readDesktopPrefs(anonymous), frost);
  assert.deepEqual(readDesktopPrefs(a), warm);

  let localAccesses = 0;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      localAccesses++;
      throw new Error('Storage unavailable');
    },
  });
  assert.deepEqual(readDesktopPrefs(anonymous), DEFAULT_DESKTOP_PREFS);
  assert.equal(localAccesses, 0);
  assert.deepEqual(readDesktopPrefs(a), warm);
  const unavailable = () => {
    throw new Error('Storage unavailable');
  };
  setStorage('sessionStorage', { getItem: unavailable, setItem: unavailable, removeItem: unavailable });
  assert.deepEqual(readDesktopPrefs(a), DEFAULT_DESKTOP_PREFS);
  assert.doesNotThrow(() => writeDesktopPrefs(frost, a));
  assert.deepEqual(notifications.at(-1), [frost, a]);
  assert.doesNotThrow(() => clearDesktopPrefsSessionHint());
  const notificationCount = notifications.length;
  unsubscribe();
  writeDesktopPrefs(warm, a);
  notifyDesktopPrefsChanged(frost, a);
  assert.equal(notifications.length, notificationCount);
} finally {
  unsubscribe();
  storageNames.forEach((name, index) => {
    const descriptor = originalStorage[index];
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  });
}

console.log('PASS desktop preferences default, migrate legacy records once, isolate accounts, and handle storage failures');
