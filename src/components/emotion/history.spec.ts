const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'history.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

interface CatalogItem {
  id: string;
  groupId: string;
  kind: 'classic' | 'emoji' | 'bear' | 'aru';
  code: string;
  aliases: string[];
  img?: string;
}

const buildEmotionCatalog = mod.exports['buildEmotionCatalog'] as (data: unknown[]) => CatalogItem[];
const readEmotionHistory = mod.exports['readEmotionHistory'] as (
  catalog: CatalogItem[],
  historyKey: string,
  opts?: { legacyKey?: string; migrateLegacy?: boolean; storage?: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } },
) => CatalogItem[];
const saveEmotionHistory = mod.exports['saveEmotionHistory'] as (
  items: CatalogItem[],
  historyKey: string,
  storage?: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void },
) => boolean;
const addEmotionHistory = mod.exports['addEmotionHistory'] as (
  history: CatalogItem[],
  item: CatalogItem,
  size: number,
) => CatalogItem[];
const renderEmotionHistoryItemHtml = mod.exports['renderEmotionHistoryItemHtml'] as (
  item: CatalogItem,
  opts?: { imgPath?: string; isRetina?: boolean },
) => string;

const catalog = buildEmotionCatalog([
  { tab: { name: 'history' }, content: [] },
  {
    tab: { name: 'classic', path: 'default/', imageName: 'default', showRetina: true },
    content: [
      { key: '呵呵', img: 'wx_thumb.gif', originalKey: { 'zh-Hans': '呵呵', en: 'Smile' } },
      { key: '哈哈', img: 'hanx_thumb.gif', originalKey: { 'zh-Hans': '哈哈', en: 'Grin' } },
    ],
  },
  {
    tab: { name: 'Smileys', type: 'emoji' },
    content: ['😀', '😄'],
  },
  {
    tab: { name: 'bear', path: 'bear/', imageName: 'bear' },
    content: [{ key: 'x 嗨', img: '01.png', originalKey: { 'zh-Hans': 'x 嗨', en: 'x Hello' } }],
  },
]);

function makeStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

// 1. Reads upstream _emotions_v2 ID entries
{
  const storage = makeStorage({
    u1_emotions_v2: JSON.stringify([
      { groupId: 'people', itemId: 'people:😄' },
      { groupId: 'classic', itemId: 'classic:wx_thumb.gif' },
      { groupId: 'bear', itemId: 'bear:01.png' },
    ]),
  });
  const items = readEmotionHistory(catalog, 'u1_emotions_v2', { legacyKey: 'u1_emotions', storage });
  assert.deepEqual(
    items.map(i => i.code),
    ['😄', '呵呵', 'x 嗨'],
  );
}

// 2. Migrates legacy HTML strings from _emotions to _emotions_v2 when _emotions_v2 is absent
{
  const storage = makeStorage({
    u2_emotions: JSON.stringify([
      '<a class="emotionItem emoji emojiChar" code="😀">😀</a>',
      '<a class="emotionItem" code="Smile"><img src="/staticfiles/images/emotion/default/wx_thumb.gif"></a>',
      '<a class="emotionItem emotionItemBear" code="x 嗨"><img src="/staticfiles/images/emotion/bear/01.gif"></a>',
    ]),
  });
  const items = readEmotionHistory(catalog, 'u2_emotions_v2', { legacyKey: 'u2_emotions', storage });
  assert.deepEqual(
    items.map(i => i.code),
    ['😀', '呵呵', 'x 嗨'],
  );
  const migratedRaw = storage.map.get('u2_emotions_v2');
  assert.ok(migratedRaw, 'Legacy history must be migrated into _emotions_v2');
  assert.equal(JSON.parse(migratedRaw).length, 3);
}

// 3. Corrupted JSON or storage errors never throw
{
  const corrupted = makeStorage({ u3_emotions_v2: '{broken-json' });
  assert.deepEqual(readEmotionHistory(catalog, 'u3_emotions_v2', { storage: corrupted }), []);

  const throwingStorage = {
    getItem: () => {
      throw new Error('QuotaExceeded');
    },
    setItem: () => {
      throw new Error('QuotaExceeded');
    },
  };
  assert.deepEqual(readEmotionHistory(catalog, 'u3_emotions_v2', { storage: throwingStorage }), []);
  assert.equal(saveEmotionHistory([], 'u3_emotions_v2', throwingStorage), false);
}

// 4. Deduplication, historySize limit, and HTML rendering
const emojiItem = catalog.find(i => i.code === '😀')!;
const classicItem = catalog.find(i => i.code === '呵呵')!;
const bearItem = catalog.find(i => i.code === 'x 嗨')!;
const updated = addEmotionHistory([classicItem, emojiItem], emojiItem, 2);
assert.deepEqual(
  updated.map(i => i.id),
  [emojiItem.id, classicItem.id],
);
assert.ok(renderEmotionHistoryItemHtml(emojiItem).includes('emojiChar'));
assert.ok(renderEmotionHistoryItemHtml(classicItem, { isRetina: false }).includes('default/wx_thumb.gif'));
assert.ok(renderEmotionHistoryItemHtml(bearItem).includes('emotionItemBear'));

console.log('emotion history spec passed');
