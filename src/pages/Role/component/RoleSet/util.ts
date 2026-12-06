import { getTranslateInfo } from 'src/utils/app';

const getTranslatedName = (appId: string, id: Parameters<typeof getTranslateInfo>[2], originalName: unknown) => getTranslateInfo(appId, null, id).name || originalName;

const translateObjectName = (appId: string, obj: unknown, idKey: string, nameKey: string) => {
  (obj as Record<string, unknown>)[nameKey] = getTranslatedName(
    appId,
    (obj as Record<string, Parameters<typeof getTranslateInfo>[2]>)[idKey],
    (obj as Record<string, unknown>)[nameKey],
  );
};

const translateArrayNames = (appId: string, array: unknown[] | undefined, idKey: string, nameKey: string) => {
  (array || []).forEach(item => translateObjectName(appId, item, idKey, nameKey));
};

// 翻译工作表相关信息
/** 角色详情里需要按应用语言包替换名称的那几块 */
interface RoleDetailForTranslate {
  sheets?: { views?: unknown[]; fields?: unknown[] }[];
  pages?: unknown[];
  chatbots?: unknown[];
}

export const fillTranslateInfo = (appId: string, roleDetail: RoleDetailForTranslate = {}) => {
  (roleDetail.sheets || []).forEach(sheet => {
    translateObjectName(appId, sheet, 'sheetId', 'sheetName');
    translateArrayNames(appId, sheet.views, 'viewId', 'viewName');
    translateArrayNames(appId, sheet.fields, 'fieldId', 'fieldName');
  });
  translateArrayNames(appId, roleDetail.pages, 'pageId', 'name');
  translateArrayNames(appId, roleDetail.chatbots, 'id', 'name');
};
