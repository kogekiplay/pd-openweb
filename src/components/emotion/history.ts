export interface StoredEmotionEntry {
  groupId: string;
  itemId: string;
}

export interface EmotionCatalogItem {
  id: string;
  groupId: string;
  kind: 'classic' | 'emoji' | 'bear' | 'aru';
  code: string;
  aliases: string[];
  img?: string | undefined;
}

export interface ClassicEmotionDataEntry {
  key?: string | undefined;
  img?: string | undefined;
  originalKey?: string | Record<string, string> | null | undefined;
}

export interface ClassicEmotionTabGroup {
  tab: {
    name?: string | undefined;
    type?: string | undefined;
    path?: string | undefined;
    showRetina?: boolean | undefined;
    size?: number | string | undefined;
    imageName?: string | undefined;
  };
  content: Array<string | ClassicEmotionDataEntry>;
}

const DEFAULT_IMAGE_BASE = '/staticfiles/images/emotion/';

export const EMOTION_GROUP_IDS = {
  CLASSIC: 'classic',
  PEOPLE: 'people',
  NATURE: 'nature',
  FOOD: 'food',
  OBJECTS: 'objects',
  EMOJI: 'emoji',
  BEAR: 'bear',
  ARU: 'aru',
} as const;

export function getEmotionHistoryKey(accountId?: string): string {
  const id =
    accountId !== undefined
      ? accountId
      : typeof md !== 'undefined'
        ? md.global?.Account?.accountId || ''
        : '';
  return `${id}_emotions_v2`;
}

export function getLegacyEmotionHistoryKey(accountId?: string): string {
  const id =
    accountId !== undefined
      ? accountId
      : typeof md !== 'undefined'
        ? md.global?.Account?.accountId || ''
        : '';
  return `${id}_emotions`;
}

function getAliases(originalKey: ClassicEmotionDataEntry['originalKey'], code: string): string[] {
  const list: string[] = [];
  if (code) list.push(code);
  if (originalKey && typeof originalKey === 'object') {
    for (const val of Object.values(originalKey)) {
      if (typeof val === 'string' && val && !list.includes(val)) {
        list.push(val);
      }
    }
  } else if (typeof originalKey === 'string' && originalKey && !list.includes(originalKey)) {
    list.push(originalKey);
  }
  return list;
}

function resolveClassicGroupId(tab: ClassicEmotionTabGroup['tab'], index: number): string {
  if (tab.path === 'bear/' || tab.imageName === 'bear') return EMOTION_GROUP_IDS.BEAR;
  if (tab.path === 'aru/' || tab.imageName === 'aru') return EMOTION_GROUP_IDS.ARU;
  if (tab.path === 'default/' || tab.imageName === 'default') return EMOTION_GROUP_IDS.CLASSIC;
  if (tab.type === 'emoji') {
    // Map the first few Unicode groups to upstream group IDs when present, otherwise emoji_<index>
    const emojiMap: Record<number, string> = {
      2: EMOTION_GROUP_IDS.PEOPLE,
      4: EMOTION_GROUP_IDS.NATURE,
      5: EMOTION_GROUP_IDS.FOOD,
      8: EMOTION_GROUP_IDS.OBJECTS,
    };
    return emojiMap[index] || `${EMOTION_GROUP_IDS.EMOJI}_${index}`;
  }
  return EMOTION_GROUP_IDS.CLASSIC;
}

/** Build a flat catalog from HEAD's emotionData array for v2 ID & legacy HTML resolution. */
export function buildEmotionCatalog(emotionData: ClassicEmotionTabGroup[]): EmotionCatalogItem[] {
  const items: EmotionCatalogItem[] = [];

  emotionData.forEach((group, groupIndex) => {
    if (!group || !group.tab || !Array.isArray(group.content) || group.content.length === 0) return;

    const groupId = resolveClassicGroupId(group.tab, groupIndex);
    if (group.tab.type === 'emoji') {
      group.content.forEach(entry => {
        if (typeof entry !== 'string' || !entry) return;
        items.push({
          id: `${groupId}:${entry}`,
          groupId,
          kind: 'emoji',
          code: entry,
          aliases: [entry],
        });
      });
      return;
    }

    const kind: EmotionCatalogItem['kind'] =
      groupId === EMOTION_GROUP_IDS.BEAR
        ? 'bear'
        : groupId === EMOTION_GROUP_IDS.ARU
          ? 'aru'
          : 'classic';

    group.content.forEach(entry => {
      if (!entry || typeof entry !== 'object') return;
      const code = entry.key || '';
      const img = entry.img || '';
      const id = img ? `${groupId}:${img}` : `${groupId}:${code}`;
      items.push({
        id,
        groupId,
        kind,
        code,
        aliases: getAliases(entry.originalKey, code),
        img,
      });
    });
  });

  return items;
}

function getAttribute(html: string, name: string): string {
  const match = String(html || '').match(new RegExp(`(?:^|\\s)${name}=(['"])(.*?)\\1`, 'i'));
  return match?.[2] ?? '';
}

function resolveObjectEntry(
  catalog: EmotionCatalogItem[],
  entry: Record<string, unknown>,
): EmotionCatalogItem | undefined {
  const groupId = typeof entry['groupId'] === 'string' ? entry['groupId'] : '';
  const itemId = typeof entry['itemId'] === 'string' ? entry['itemId'] : '';
  if (!itemId) return undefined;

  // 1. Exact match on groupId + id (e.g. classic:wx_thumb.gif, bear:01.png, people:😀)
  const exact = catalog.find(item => item.id === itemId && (!groupId || item.groupId === groupId));
  if (exact) return exact;

  // 2. Upstream emoji itemId format `<groupId>:<emojiChar>` may live under a different emoji subgroup in HEAD
  const colonIdx = itemId.indexOf(':');
  const suffix = colonIdx >= 0 ? itemId.slice(colonIdx + 1) : itemId;
  if (!suffix) return undefined;

  if (groupId === EMOTION_GROUP_IDS.CLASSIC || groupId === EMOTION_GROUP_IDS.BEAR || groupId === EMOTION_GROUP_IDS.ARU) {
    return catalog.find(
      item =>
        item.groupId === groupId &&
        (item.img === suffix ||
          item.code === suffix ||
          item.aliases.includes(suffix) ||
          (item.img && item.img.replace(/\.png$/i, '.gif') === suffix)),
    );
  }

  return catalog.find(item => item.kind === 'emoji' && item.code === suffix);
}

export function resolveLegacyHtmlItem(
  catalog: EmotionCatalogItem[],
  html: string,
): EmotionCatalogItem | undefined {
  const code = getAttribute(html, 'code');
  const className = getAttribute(html, 'class');
  const srcMatch = String(html || '').match(/<img[^>]+src=(['"])(.*?)\1/i);
  const src = getAttribute(html, 'src') || srcMatch?.[2] || '';
  const fileName = src.split('/').pop() || '';
  const classTokens = className.split(/\s+/);

  if (classTokens.includes('emoji')) {
    const found = catalog.find(item => item.kind === 'emoji' && item.code === code);
    if (found) return found;
    if (code) {
      return {
        id: `${EMOTION_GROUP_IDS.PEOPLE}:${code}`,
        groupId: EMOTION_GROUP_IDS.PEOPLE,
        kind: 'emoji',
        code,
        aliases: [code],
      };
    }
    return undefined;
  }

  let targetKind: EmotionCatalogItem['kind'] = 'classic';
  if (classTokens.includes('emotionItemBear') || src.includes('/bear/')) {
    targetKind = 'bear';
  } else if (classTokens.includes('emotionItemAru') || src.includes('/aru/')) {
    targetKind = 'aru';
  }

  return catalog.find(
    item =>
      item.kind === targetKind &&
      ((code && (item.code === code || item.aliases.includes(code))) ||
        (fileName &&
          item.img &&
          (item.img === fileName || item.img.replace(/\.png$/i, '.gif') === fileName))),
  );
}

function safeJsonParseArray(rawValue: string | null | undefined): unknown[] {
  if (!rawValue || typeof rawValue !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseEmotionHistory(
  rawValue: string | null | undefined,
  catalog: EmotionCatalogItem[],
): EmotionCatalogItem[] {
  const storedItems = safeJsonParseArray(rawValue);
  if (!storedItems.length) return [];

  const resolved: EmotionCatalogItem[] = [];
  const seen = new Set<string>();

  for (const rawItem of storedItems.slice(0, 100)) {
    let matched: EmotionCatalogItem | undefined;
    if (rawItem && typeof rawItem === 'object') {
      matched = resolveObjectEntry(catalog, rawItem as Record<string, unknown>);
    } else if (typeof rawItem === 'string') {
      matched = resolveLegacyHtmlItem(catalog, rawItem);
    }

    if (matched && !seen.has(matched.id)) {
      seen.add(matched.id);
      resolved.push(matched);
    }
  }

  return resolved;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function saveEmotionHistory(
  items: EmotionCatalogItem[],
  historyKey: string = getEmotionHistoryKey(),
  storage?: StorageLike | null,
): boolean {
  const store = storage ?? getDefaultStorage();
  if (!store) return false;
  try {
    const payload: StoredEmotionEntry[] = items.map(item => ({ groupId: item.groupId, itemId: item.id }));
    store.setItem(historyKey, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function readEmotionHistory(
  catalog: EmotionCatalogItem[],
  historyKey: string = getEmotionHistoryKey(),
  options: {
    legacyKey?: string | undefined;
    migrateLegacy?: boolean | undefined;
    storage?: StorageLike | null | undefined;
  } = {},
): EmotionCatalogItem[] {
  const { legacyKey = getLegacyEmotionHistoryKey(), migrateLegacy = true, storage } = options;
  const store = storage ?? getDefaultStorage();
  if (!store) return [];

  try {
    const storedValue = store.getItem(historyKey);
    if (storedValue !== null && storedValue !== undefined) {
      return parseEmotionHistory(storedValue, catalog);
    }

    if (legacyKey && legacyKey !== historyKey) {
      const legacyValue = store.getItem(legacyKey);
      const legacyItems = parseEmotionHistory(legacyValue, catalog);
      if (legacyItems.length && migrateLegacy) {
        saveEmotionHistory(legacyItems, historyKey, store);
      }
      return legacyItems;
    }

    return [];
  } catch {
    return [];
  }
}

export function addEmotionHistory(
  history: EmotionCatalogItem[],
  item: EmotionCatalogItem,
  historySize: number,
): EmotionCatalogItem[] {
  return [item, ...history.filter(current => current.id !== item.id)].slice(0, Math.max(1, historySize));
}

export function renderEmotionHistoryItemHtml(
  item: EmotionCatalogItem,
  options: {
    imgPath?: string | undefined;
    isRetina?: boolean | undefined;
  } = {},
): string {
  const imgPath = options.imgPath || DEFAULT_IMAGE_BASE;
  const isRetina =
    options.isRetina !== undefined
      ? options.isRetina
      : typeof window !== 'undefined' && (window.devicePixelRatio || 1) > 1;

  if (item.kind === 'emoji') {
    return `<a class="emotionItem emoji emojiChar" code="${item.code}">${item.code}</a>`;
  }

  if (item.kind === 'bear') {
    return `<a class="emotionItem emotionItemBear" code="${item.code}"><img src="${imgPath}bear/${item.img || ''}"></a>`;
  }

  if (item.kind === 'aru') {
    return `<a class="emotionItem emotionItemAru" code="${item.code}"><img src="${imgPath}aru/${item.img || ''}"></a>`;
  }

  const retinaPrefix = isRetina ? 'retina/' : '';
  return `<a class="emotionItem" code="${item.code}"><img height="24" width="24" src="${imgPath}default/${retinaPrefix}${item.img || ''}"></a>`;
}
