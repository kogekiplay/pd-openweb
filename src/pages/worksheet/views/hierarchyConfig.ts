import { get } from 'lodash';

interface HierarchyConfigView {
  viewId?: string | undefined;
  advancedSetting?: {
    defaultlayertime?: string | number | undefined;
    defaultlayer?: string | number | undefined;
  } | undefined;
}

interface HierarchyConfig {
  levelUpdateTime?: string | number;
}

export function updateHierarchyConfigLevel(view: HierarchyConfigView) {
  const viewId = view.viewId;
  const defaultlayertime = get(view, 'advancedSetting.defaultlayertime');
  const defaultlayer = get(view, 'advancedSetting.defaultlayer');
  const config: HierarchyConfig = safeParse(localStorage.getItem(`hierarchyConfig-${viewId}`)) || {};
  const { levelUpdateTime } = config;

  if (defaultlayer && defaultlayertime) {
    if (!levelUpdateTime || Number(defaultlayertime) > Number(levelUpdateTime)) {
      safeLocalStorageSetItem(`hierarchyConfig-${viewId}`, JSON.stringify({ ...config, level: Number(defaultlayer) }));
    }
  }
}
