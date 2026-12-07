import appManagementApi from 'src/api/appManagement';
import type { GlobalAppInfo } from 'src/common/globalStoreTypes';
import type { AppOptimizationValue } from 'src/utils/sseTypes';

const CUSTOM_ICON_BASE = 'https://fp1.mingdaoyun.cn/customIcon/';

type OptimizationChange = Pick<AppOptimizationValue, 'name' | 'icon'>;
type OptimizationMap = Record<string, OptimizationChange | undefined> & { app?: OptimizationChange | undefined };
interface TreeItem {
  id: string;
  name?: string | undefined;
  icon?: string | undefined;
  type?: number | undefined;
}
interface SectionItemPayload {
  id: string;
  name: string | undefined;
  icon: string | undefined;
  type: string;
}
interface SectionPayload {
  id: string;
  name: string | undefined;
  icon: string | undefined;
  type: 'Section';
  item: SectionItemPayload[];
  childSections: SectionPayload[];
}
interface SaveChangesParams {
  appInfo?: GlobalAppInfo | undefined;
  optimizedMap: OptimizationMap;
  selectedIds: string[];
  editName: boolean;
  editIcon: boolean;
  isLine: boolean;
  treeData: TreeItem[];
}
interface SheetListUpdate {
  id: string;
  workSheetName: string | undefined;
  icon: string | undefined;
  iconUrl: string | undefined;
}
interface BatchEditPayload {
  appId: string | undefined;
  sections: SectionPayload[];
  name?: string;
  icon?: string;
}

const getEffectiveIconName = (iconName: string | undefined, lineStyle: boolean): string | undefined => {
  if (!iconName) return undefined;
  if (lineStyle) return iconName.endsWith('_line') ? iconName : `${iconName}_line`;
  return iconName.endsWith('_line') ? iconName.replace(/_line$/, '') : iconName;
};

const mapItemType = (type: number | undefined): string => {
  if (type === 0) return 'Worksheet';
  if (type === 1) return 'CustomPage';
  return String(type);
};

const buildSectionPayload = (
  section: NonNullable<NonNullable<GlobalAppInfo['sections']>[number]>,
  changeMap: Record<string, OptimizationChange | undefined>,
): SectionPayload | null => {
  const sectionId = section.appSectionId;
  if (!sectionId) return null;
  const sectionChange = changeMap[sectionId];

  const itemPayload: SectionItemPayload[] = [];
  section.workSheetInfo?.forEach(wsItem => {
    const itemId = wsItem.workSheetId;
    if (!itemId) return;
    const itemChange = changeMap[itemId];
    if (!itemChange) return;
    itemPayload.push({
      id: itemId,
      name: itemChange.name || wsItem.workSheetName,
      icon: itemChange.icon || wsItem.icon,
      type: mapItemType(wsItem.type),
    });
  });

  const childSectionPayload: SectionPayload[] = [];
  section.childSections?.forEach(childSection => {
    const childPayload = buildSectionPayload(childSection, changeMap);

    if (childPayload) {
      childSectionPayload.push(childPayload);
    }
  });

  if (!sectionChange && !itemPayload.length && !childSectionPayload.length) {
    return null;
  }

  return {
    id: sectionId,
    name: sectionChange?.name || section.name,
    icon: sectionChange?.icon || section.icon,
    type: 'Section',
    item: itemPayload,
    childSections: childSectionPayload,
  };
};

function buildChanges({ optimizedMap, selectedIds, editName, editIcon, isLine, treeData }: SaveChangesParams) {
  return selectedIds
    .filter(id => id !== 'app')
    .map(id => {
      const item = treeData.find(i => i.id === id);
      if (!item) return { id, name: undefined, icon: undefined };
      const override = optimizedMap[id];
      return {
        id,
        name: editName && override?.name ? override.name : item.name,
        icon: editIcon && override?.icon ? getEffectiveIconName(override.icon, isLine) : item.icon,
      };
    });
}

/** 供 Redux 更新左侧列表用：返回 { id, workSheetName, icon, iconUrl }[]，不含 app */
export function buildSheetListUpdates(params: SaveChangesParams): SheetListUpdate[] {
  const changes = buildChanges(params as SaveChangesParams);
  return changes
    .filter(c => c.id !== 'app')
    .map(c => ({
      id: c.id,
      workSheetName: c.name,
      icon: c.icon,
      iconUrl: c.icon ? `${CUSTOM_ICON_BASE}${c.icon}.svg` : undefined,
    }));
}

interface SaveOptimizationParams extends Omit<SaveChangesParams, 'appInfo'> {
  appInfo: GlobalAppInfo;
}

export function saveOptimizationResult({
  appInfo,
  optimizedMap,
  selectedIds,
  editName,
  editIcon,
  isLine,
  treeData,
}: SaveOptimizationParams) {
  const changes = buildChanges({ optimizedMap, selectedIds, editName, editIcon, isLine, treeData });

  const changeMap = changes.reduce<Record<string, (typeof changes)[number]>>((map, item) => {
    map[item.id] = item;
    return map;
  }, {});

  const sectionsPayload = (appInfo.sections || [])
    .map(section => buildSectionPayload(section, changeMap))
    .filter(section => section !== null);

  const appNameCandidate = editName ? optimizedMap.app?.name : undefined;
  const appNameChanged = !!appNameCandidate && appNameCandidate !== appInfo.name;
  const appIconCandidate =
    editIcon && optimizedMap.app?.icon ? getEffectiveIconName(optimizedMap.app.icon, isLine) : undefined;
  const appIconChanged = !!appIconCandidate && appIconCandidate !== appInfo.icon;

  const payload: BatchEditPayload = {
    appId: appInfo.id || (appInfo as GlobalAppInfo & { appId?: string }).appId,
    sections: sectionsPayload,
  };

  if (appNameChanged) {
    payload.name = appNameCandidate;
  }

  if (appIconChanged) {
    payload.icon = appIconCandidate;
  }

  if (!sectionsPayload.length && !appNameChanged && !appIconChanged) {
    return Promise.resolve(null);
  }

  return appManagementApi.batchEditItemInfo(payload);
}
