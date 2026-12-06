import { v4 as uuidv4 } from 'uuid';
import { DEFAULT_DATA } from 'src/pages/widgetConfig/config/widget';
import { enumWidgetType } from 'src/pages/widgetConfig/util';

export const initData = (enumType?: string | undefined, type?: number | null | undefined, controlId?: string) => {
  const tempDefault = {
    ...DEFAULT_DATA[enumType as keyof typeof DEFAULT_DATA],
    size: 12,
    type: type || enumWidgetType[enumType!],
    controlId: controlId ? controlId : uuidv4(),
    fieldPermission: '110', //默认收集
  } as import('src/utils/controlTypes').FormControl;

  if (tempDefault.advancedSetting) {
    (tempDefault.advancedSetting as { showselectall?: string }).showselectall = '0';
  }

  return tempDefault;
};
