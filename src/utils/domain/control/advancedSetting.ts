import { INK_LIGHT_HEX } from 'src/common/theme/palette';

export { getAdvanceSetting, handleAdvancedSettingChange } from 'src/utils/controlCommon';
export { parseAdvancedSetting } from 'src/utils/control';

export const getSplitLineTextColor = (color?: string | null): string =>
  !color || color.trim().toLowerCase() === INK_LIGHT_HEX ? 'var(--color-text-primary)' : color;
