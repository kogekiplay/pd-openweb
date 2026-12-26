import type {
  ApiAppInfo,
  ApiAuthorize,
  ApiDocNode,
  ApiField,
  ApiMenuField,
  ApiMenuItem,
  ApiOptionConfig,
  ApiRecord,
  ApiShareData,
  ApiShareResponse,
  ApiSidebarItem,
  ApiSideItem,
  ApiSwitchPermit,
  ApiTemplateControl,
  ApiWorkflowInfo,
  ApiWorksheetMetadata,
} from './types';

export function isRecord(value: unknown): value is ApiRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
const optionalString = (value: unknown): value is string | null | undefined =>
  value == null || typeof value === 'string';
const optionalNumber = (value: unknown): value is number | null | undefined =>
  value == null || typeof value === 'number';
const optionalBoolean = (value: unknown): value is boolean | null | undefined =>
  value == null || typeof value === 'boolean';
const optionalRequired = (value: unknown): boolean => optionalString(value) || typeof value === 'boolean';
const configString = (value: unknown): boolean => value === undefined || typeof value === 'string';
function fields(value: ApiRecord, keys: string[], valid: (value: unknown) => boolean): boolean {
  return keys.every(key => valid(value[key]));
}
function arrayOf<T>(value: unknown, valid: (value: unknown) => value is T): value is T[] {
  return Array.isArray(value) && Array.from(value).every(valid);
}
function mapping(value: unknown): value is Record<string, string | null | undefined> {
  return isRecord(value) && Object.values(value).every(optionalString);
}
function description(value: unknown): value is ApiField['desc'] {
  return optionalString(value) || arrayOf(value, mapping);
}
export function isApiField(value: unknown): value is ApiField {
  return (
    isRecord(value) &&
    fields(
      value,
      ['id', 'linkid', 'controlId', 'controlName', 'dataSource', 'alias', 'value', 'dataType', 'description'],
      optionalString,
    ) &&
    (optionalString(value['name']) || optionalNumber(value['name'])) &&
    (optionalString(value['type']) || optionalNumber(value['type'])) &&
    fields(value, ['required', 'isRequired'], optionalRequired) &&
    optionalBoolean(value['isSupport']) &&
    description(value['desc'])
  );
}
export function apiFields(value: unknown): ApiField[] {
  if (!arrayOf(value, isApiField)) throw new TypeError('Invalid worksheet API fields');
  return value;
}
function isMenuField(value: unknown): value is ApiMenuField {
  return isRecord(value) && ['key', 'text', 'className'].every(key => typeof value[key] === 'string');
}
function isMenu(value: unknown): value is ApiMenuItem {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['title'] === 'string' &&
    fields(value, ['type', 'btnText', 'apiName'], configString) &&
    (value['isGet'] === undefined || typeof value['isGet'] === 'boolean') &&
    (value['data'] === undefined || arrayOf(value['data'], isApiField)) &&
    (value['fields'] === undefined || arrayOf(value['fields'], isMenuField)) &&
    (value['requestData'] === undefined || isRecord(value['requestData']))
  );
}
/** Return the checked originals: views/data-pipeline rendering intentionally mutate menu metadata. */
export function apiMenuItems(value: unknown): ApiMenuItem[] {
  if (!arrayOf(value, isMenu)) throw new TypeError('Invalid worksheet API menu');
  return value;
}
function isSidebar(value: unknown): value is ApiSidebarItem {
  return (
    isRecord(value) &&
    typeof value['key'] === 'string' &&
    typeof value['title'] === 'string' &&
    configString(value['render']) &&
    (value['args'] === undefined || typeof value['args'] === 'number')
  );
}
export function apiSidebarItems(value: unknown): ApiSidebarItem[] {
  if (!arrayOf(value, isSidebar)) throw new TypeError('Invalid worksheet API sidebar');
  return value;
}
function docNode(value: unknown, ancestors: Set<object>): value is ApiDocNode {
  if (!isRecord(value) || ancestors.has(value)) return false;
  if (
    !fields(
      value,
      [
        'name',
        'id',
        'keyName',
        'sectionId',
        'worksheetId',
        'controlId',
        'viewId',
        'alias',
        'value',
        'linkid',
        'title',
        'key',
        'apiUrl',
        'appKey',
        'sign',
      ],
      optionalString,
    ) ||
    !(optionalString(value['type']) || optionalNumber(value['type'])) ||
    !optionalRequired(value['required']) ||
    !optionalNumber(value['width']) ||
    !description(value['desc']) ||
    !(value['controls'] == null || arrayOf(value['controls'], isApiField))
  )
    return false;
  ancestors.add(value);
  const valid = ['data', 'views', 'items'].every(
    key => value[key] == null || arrayOf(value[key], item => docNode(item, ancestors)),
  );
  ancestors.delete(value);
  return valid;
}
function isDoc(value: unknown): value is ApiDocNode {
  return docNode(value, new Set());
}
export function apiDocuments(value: unknown): ApiDocNode[] {
  if (!arrayOf(value, isDoc)) throw new TypeError('Invalid worksheet API documentation');
  return value;
}
function isSideItem(value: unknown): value is ApiSideItem {
  return (
    isRecord(value) &&
    fields(value, ['id', 'workSheetId', 'workSheetName', 'name', 'worksheetId'], optionalString) &&
    optionalNumber(value['startAppType'])
  );
}
export function apiSideItems(value: unknown): ApiSideItem[] {
  if (!arrayOf(value, isSideItem)) throw new TypeError('Invalid worksheet API sidebar records');
  return value;
}
function isAppInfo(value: unknown): value is ApiAppInfo {
  if (
    !isRecord(value) ||
    !fields(value, ['apiUrl', 'id', 'projectId', 'iconUrl', 'iconColor', 'navColor', 'name'], optionalString) ||
    !optionalNumber(value['appStatus'])
  )
    return false;
  const request = value['apiRequest'],
    response = value['apiResponse'],
    lang = value['langInfo'];
  return (
    (request == null || (isRecord(request) && fields(request, ['appKey', 'sign'], optionalString))) &&
    (response == null ||
      (isRecord(response) &&
        fields(response, ['appId', 'projectId'], optionalString) &&
        (response['sections'] == null || arrayOf(response['sections'], isDoc)))) &&
    (lang == null ||
      (isRecord(lang) &&
        optionalString(lang['appLangId']) &&
        (optionalString(lang['version']) || optionalNumber(lang['version'])))) &&
    (value['openApiWhiteList'] == null || arrayOf(value['openApiWhiteList'], (v): v is string => typeof v === 'string'))
  );
}
export function apiAppInfo(value: unknown): ApiAppInfo {
  if (!isAppInfo(value)) throw new TypeError('Invalid worksheet API application');
  return value;
}
function isAuthorize(value: unknown): value is ApiAuthorize {
  return (
    isRecord(value) &&
    typeof value['appKey'] === 'string' &&
    typeof value['sign'] === 'string' &&
    fields(value, ['name', 'appName', 'remark', 'createTime'], optionalString) &&
    fields(value, ['status', 'type'], optionalNumber) &&
    optionalBoolean(value['viewNull']) &&
    (value['creater'] == null ||
      (isRecord(value['creater']) && fields(value['creater'], ['avatar', 'fullname'], optionalString)))
  );
}
export function apiAuthorizes(value: unknown): ApiAuthorize[] {
  if (!arrayOf(value, isAuthorize)) throw new TypeError('Invalid worksheet API authorizations');
  return value;
}
export function apiOptions(value: unknown): ApiOptionConfig {
  if (isEmptyList(value)) return value;
  if (!isRecord(value) || !(value['requestParams'] == null || arrayOf(value['requestParams'], isApiField)))
    throw new TypeError('Invalid option-set API description');
  return value;
}
function isEmptyList(value: unknown): value is [] {
  return Array.isArray(value) && value.length === 0;
}
export function optionParameters(value: ApiOptionConfig): ApiField[] | undefined {
  return Array.isArray(value) ? undefined : (value.requestParams ?? undefined);
}
export function formatOptionRequired(value: ApiField['isRequired']): string {
  if (typeof value !== 'string') return value ? _l('是') : _l('否');
  const normalized = value.trim().toLowerCase();
  if (['', 'false', '0', 'no', '否'].includes(normalized)) return _l('否');
  if (['true', '1', 'yes', '是'].includes(normalized)) return _l('是');
  return value;
}
function isWorkflow(value: unknown): value is ApiWorkflowInfo {
  return (
    isRecord(value) &&
    fields(value, ['processId', 'name', 'url'], optionalString) &&
    optionalNumber(value['outType']) &&
    (value['inputs'] == null || arrayOf(value['inputs'], isApiField)) &&
    (value['outputs'] == null || arrayOf(value['outputs'], isApiField))
  );
}
export function apiWorkflow(value: unknown): ApiWorkflowInfo {
  if (!isWorkflow(value)) throw new TypeError('Invalid workflow API documentation');
  return value;
}
type ApiTemplateControlResponse = ApiTemplateControl<null | undefined>;
const controlStrings = [
  'controlId',
  'controlName',
  'alias',
  'controlPermissions',
  'unit',
  'dataSource',
  'strDefault',
  'appId',
  'viewId',
  'coverCid',
];
const controlNumbers = ['type', 'sourceControlType', 'enumDefault', 'enumDefault2', 'dot', 'row', 'col', 'originType'];
const optionStrings = ['value', 'color'];
const optionNumbers = ['index', 'score'];
function isTemplateOption(value: unknown): value is NonNullable<ApiTemplateControlResponse['options']>[number] {
  return (
    isRecord(value) &&
    typeof value['key'] === 'string' &&
    fields(value, optionStrings, optionalString) &&
    fields(value, optionNumbers, optionalNumber) &&
    optionalBoolean(value['isDeleted'])
  );
}
function templateControl(value: unknown, ancestors: Set<object>): value is ApiTemplateControlResponse {
  if (
    !isRecord(value) ||
    ancestors.has(value) ||
    !fields(value, controlStrings, optionalString) ||
    !fields(value, controlNumbers, optionalNumber) ||
    !(value['options'] == null || arrayOf(value['options'], isTemplateOption)) ||
    !(value['showControls'] == null || arrayOf(value['showControls'], (v): v is string => typeof v === 'string')) ||
    !(value['advancedSetting'] == null || mapping(value['advancedSetting']))
  )
    return false;
  ancestors.add(value);
  const valid = value['sourceControl'] == null || templateControl(value['sourceControl'], ancestors);
  ancestors.delete(value);
  return valid;
}
function isTemplateControl(value: unknown): value is ApiTemplateControlResponse {
  return templateControl(value, new Set());
}
export function apiTemplateControls(value: unknown): ApiTemplateControlResponse[] {
  if (!arrayOf(value, isTemplateControl)) throw new TypeError('Invalid worksheet API template controls');
  return value;
}
function isPermit(value: unknown): value is ApiSwitchPermit<null | undefined> {
  return (
    isRecord(value) &&
    typeof value['type'] === 'number' &&
    typeof value['state'] === 'boolean' &&
    (value['viewIds'] == null || arrayOf(value['viewIds'], (v): v is string => typeof v === 'string'))
  );
}
export function apiWorksheetMetadata(value: unknown): ApiWorksheetMetadata | undefined {
  if (value == null) return undefined;
  if (!isRecord(value) || !optionalString(value['alias'])) throw new TypeError('Invalid worksheet API metadata');
  const template = value['template'],
    switches = value['switches'];
  if (
    !(
      template == null ||
      (isRecord(template) && (template['controls'] == null || arrayOf(template['controls'], isTemplateControl)))
    ) ||
    !(switches == null || arrayOf(switches, isPermit))
  )
    throw new TypeError('Invalid worksheet API controls/permissions');
  return value;
}
const filterControlKeys = [
  ...controlStrings,
  ...controlNumbers,
  'options',
  'showControls',
  'advancedSetting',
  'sourceControl',
];
const filterOptionKeys = [...optionStrings, ...optionNumbers, 'isDeleted'];
function clearNulls(record: ApiRecord, keys: string[]) {
  for (const key of keys) {
    if (record[key] === null) record[key] = undefined;
  }
}
function prepareFilterControl(control: ApiTemplateControlResponse) {
  clearNulls(control, filterControlKeys);
  if (control.advancedSetting) clearNulls(control.advancedSetting, Object.keys(control.advancedSetting));
  for (const option of control.options ?? []) clearNulls(option, filterOptionKeys);
  if (control.sourceControl) prepareFilterControl(control.sourceControl);
}
/** Adapt validated fields to FilterConfig's undefined defaults without replacing controls or opaque metadata. */
export function prepareFilterMetadata(
  metadata: ApiWorksheetMetadata,
): asserts metadata is ApiWorksheetMetadata<undefined> {
  for (const control of metadata.template?.controls ?? []) prepareFilterControl(control);
  for (const permit of metadata.switches ?? []) {
    if (permit.viewIds === null) permit.viewIds = undefined;
  }
}
function isShareData(value: unknown): value is ApiShareData {
  return (
    isRecord(value) &&
    fields(
      value,
      ['appId', 'projectId', 'appIcon', 'appIconColor', 'appName', 'appNavColor', 'clientId'],
      optionalString,
    )
  );
}
export function apiShare(value: unknown): ApiShareResponse {
  if (
    !isRecord(value) ||
    typeof value['resultCode'] !== 'number' ||
    !(value['data'] == null || isShareData(value['data']))
  )
    throw new TypeError('Invalid API share response');
  if (value['resultCode'] === 1 && (!isShareData(value['data']) || !value['data']['appId']))
    throw new TypeError('Missing shared application ID');
  return value;
}
export function viewDescriptions(value: unknown): Array<Record<string, string | null | undefined>> {
  const rows = apiDocuments(value);
  return rows.map(row => ({ [String(row.name)]: row.viewId }));
}
export function textField(value: unknown): string | undefined {
  if (!optionalString(value)) throw new TypeError('Invalid worksheet API display text');
  return value ?? undefined;
}
export function displayDescription(value: ApiField['desc']): string | undefined {
  return Array.isArray(value) ? JSON.stringify(value) : (value ?? undefined);
}
export function parseExample(value: string): unknown {
  return JSON.parse(value);
}
export function cachedPosition(value: string | null): {
  selectId?: string | undefined;
  expandIds?: Array<string | null | undefined> | undefined;
} {
  if (value === null) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      !isRecord(parsed) ||
      !configString(parsed['selectId']) ||
      !(
        parsed['expandIds'] === undefined ||
        arrayOf(parsed['expandIds'], (v): v is string | null | undefined => v == null || typeof v === 'string')
      )
    )
      return {};
    return parsed;
  } catch {
    return {};
  }
}
export function errorInfo(value: unknown): { message: string; errorCode: number | undefined } {
  return {
    message: isRecord(value) && typeof value['message'] === 'string' ? value['message'] : _l('加载失败，请重试'),
    errorCode: isRecord(value) && typeof value['errorCode'] === 'number' ? value['errorCode'] : undefined,
  };
}
export function relationExample(value: unknown): {
  length: number | undefined;
  rowIds: string[] | undefined;
  isAdd: boolean | undefined;
} {
  if (value == null) return { length: 0, rowIds: undefined, isAdd: undefined };
  if (Array.isArray(value)) return { length: value.length, rowIds: undefined, isAdd: undefined };
  if (!isRecord(value) || !optionalNumber(value['length']) || !optionalBoolean(value['isAdd']))
    throw new TypeError('Invalid API relation value example');
  const rawRowIds = value['rowIds'];
  let rowIds: string[] | undefined;
  if (rawRowIds != null) {
    if (!arrayOf(rawRowIds, (v): v is string => typeof v === 'string'))
      throw new TypeError('Invalid API relation value example');
    rowIds = rawRowIds;
  }
  return { length: value['length'] ?? undefined, rowIds, isAdd: value['isAdd'] ?? undefined };
}
