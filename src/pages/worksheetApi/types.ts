export interface ApiRecord {
  [metadata: string]: unknown;
}
type Optional<T> = T | null | undefined;

export interface ApiShareData extends ApiRecord {
  appId?: Optional<string>;
  projectId?: Optional<string>;
  appIcon?: Optional<string>;
  appIconColor?: Optional<string>;
  appName?: Optional<string>;
  appNavColor?: Optional<string>;
  clientId?: Optional<string>;
}
export interface ApiShareResponse extends ApiRecord {
  resultCode?: number | undefined;
  data?: Optional<ApiShareData>;
}
export interface ApiRequestInfo {
  appKey?: Optional<string>;
  sign?: Optional<string>;
}
export interface ApiAppInfo extends ApiRecord {
  apiUrl?: Optional<string>;
  apiRequest?: Optional<ApiRequestInfo>;
  apiResponse?: Optional<{
    appId?: Optional<string>;
    projectId?: Optional<string>;
    sections?: Optional<ApiSection[]>;
  }>;
  appStatus?: Optional<number>;
  id?: Optional<string>;
  projectId?: Optional<string>;
  langInfo?: Optional<{ appLangId?: Optional<string>; version?: Optional<string | number> }>;
  openApiWhiteList?: Optional<string[]>;
  iconUrl?: Optional<string>;
  iconColor?: Optional<string>;
  navColor?: Optional<string>;
  name?: Optional<string>;
}
export interface ApiAuthorize extends ApiRecord {
  appKey: string;
  sign: string;
  name?: Optional<string>;
  appName?: Optional<string>;
  remark?: Optional<string>;
  status?: Optional<number>;
  type?: Optional<number>;
  viewNull?: Optional<boolean>;
  createTime?: Optional<string>;
  creater?: Optional<{ avatar?: Optional<string>; fullname?: Optional<string> }>;
}
export interface ApiDisplayAuthorize extends ApiAuthorize {
  name?: string | undefined;
  appName?: string | undefined;
  remark: string;
}
export interface WorksheetApiProps {
  isSharePage?: boolean | undefined;
  appId?: string | undefined;
  shareData?: ApiShareData | undefined;
}
export interface ApiMenuField {
  key: string;
  text: string;
  className: string;
}
export interface ApiHeader {
  width: number;
  title: string;
  key: string;
}
export interface ApiMenuItem extends ApiRecord {
  id: string;
  title: string;
  type?: string | undefined;
  btnText?: string | undefined;
  apiName?: string | undefined;
  isGet?: boolean | undefined;
  data?: ApiField[] | undefined;
  fields?: ApiMenuField[] | undefined;
  requestData?: ApiRecord | undefined;
  successData?: unknown;
  errorData?: unknown;
  cityData?: unknown;
}
export interface ApiSidebarItem {
  key: string;
  title: string;
  render?: string | undefined;
  args?: number | undefined;
}
export interface ApiSideItem extends ApiRecord {
  id?: Optional<string>;
  workSheetId?: Optional<string>;
  workSheetName?: Optional<string>;
  name?: Optional<string>;
  startAppType?: Optional<number>;
  worksheetId?: Optional<string>;
}
/** Only the documentation fields actually consumed by this page are declared. */
export interface ApiDocNode extends ApiRecord {
  type?: Optional<number | string>;
  desc?: Optional<string | Array<Record<string, Optional<string>>>>;
  name?: Optional<string>;
  id?: Optional<string>;
  keyName?: Optional<string>;
  sectionId?: Optional<string>;
  worksheetId?: Optional<string>;
  controlId?: Optional<string>;
  viewId?: Optional<string>;
  alias?: Optional<string>;
  value?: Optional<string>;
  required?: Optional<string | boolean>;
  linkid?: Optional<string>;
  width?: Optional<number>;
  title?: Optional<string>;
  key?: Optional<string>;
  data?: Optional<ApiDocNode[]>;
  controls?: Optional<ApiField[]>;
  views?: Optional<ApiDocNode[]>;
  items?: Optional<ApiDocNode[]>;
  apiUrl?: Optional<string>;
  appKey?: Optional<string>;
  sign?: Optional<string>;
}
export interface ApiSection extends ApiDocNode {}
export interface ApiField extends ApiRecord {
  id?: Optional<string>;
  linkid?: Optional<string>;
  /** Parameter names are strings; appendix enum rows also have numeric names. */
  name?: Optional<string | number>;
  controlId?: Optional<string>;
  controlName?: Optional<string>;
  dataSource?: Optional<string>;
  type?: Optional<number | string>;
  alias?: Optional<string>;
  value?: Optional<string>;
  required?: Optional<boolean | string>;
  desc?: Optional<string | Array<Record<string, Optional<string>>>>;
  isSupport?: Optional<boolean>;
  isRequired?: Optional<boolean | string>;
  dataType?: Optional<string>;
  description?: Optional<string>;
  example?: unknown;
  relationValue?: unknown;
}
export type ApiOptionConfig = { requestParams?: Optional<ApiField[]>; [metadata: string]: unknown } | [];
export interface ApiWorkflowInfo extends ApiRecord {
  processId?: Optional<string>;
  name?: Optional<string>;
  url?: Optional<string>;
  outType?: Optional<number>;
  inputs?: Optional<ApiField[]>;
  outputs?: Optional<ApiField[]>;
}
/** FilterConfig uses undefined for missing values. The API can also send explicit nulls. */
export interface ApiTemplateControl<Empty extends null | undefined = undefined> extends ApiRecord {
  controlId?: string | Empty;
  controlName?: string | Empty;
  alias?: string | Empty;
  type?: number | Empty;
  sourceControlType?: number | Empty;
  enumDefault?: number | Empty;
  enumDefault2?: number | Empty;
  dot?: number | Empty;
  row?: number | Empty;
  col?: number | Empty;
  controlPermissions?: string | Empty;
  unit?: string | Empty;
  dataSource?: string | Empty;
  strDefault?: string | Empty;
  originType?: number | Empty;
  appId?: string | Empty;
  viewId?: string | Empty;
  coverCid?: string | Empty;
  showControls?: string[] | Empty;
  advancedSetting?: Record<string, string | Empty> | Empty;
  sourceControl?: ApiTemplateControl<Empty> | Empty;
  options?:
    | Array<{
        key: string;
        value?: string | Empty;
        index?: number | Empty;
        isDeleted?: boolean | Empty;
        score?: number | Empty;
        color?: string | Empty;
      }>
    | Empty;
}
export interface ApiSwitchPermit<Empty extends null | undefined = undefined> extends ApiRecord {
  type: number;
  state: boolean;
  viewIds?: string[] | Empty;
}
export interface ApiWorksheetMetadata<Empty extends null | undefined = null | undefined> {
  alias?: Optional<string>;
  template?: Optional<{ controls?: Optional<ApiTemplateControl<Empty>[]> }>;
  switches?: Optional<ApiSwitchPermit<Empty>[]>;
}
export interface ApiWorksheetState {
  data: ApiDocNode[];
  worksheetList?: ApiSideItem[] | undefined;
  selectId: string | undefined;
  dataApp: ApiAppInfo;
  loading: boolean;
  loadError?: string | undefined;
  showMoreOption: boolean;
  appKey: string;
  authorizes: ApiDisplayAuthorize[];
  addSecretKey: boolean;
  errorCode: number | undefined;
  aliasDialog: { visible: boolean; type?: string | undefined };
  templateControls: ApiTemplateControl[];
  sheetSwitchPermit: ApiSwitchPermit[] | undefined;
  appInfo: ApiAppInfo;
  whiteListDialog: boolean;
  showWorksheetAliasDialog: boolean;
  addOptionsParams: ApiOptionConfig;
  getOptionsParams: ApiOptionConfig;
  selectWorkflowId: string | undefined;
  pbcList: ApiSideItem[];
  workflowInfo: ApiWorkflowInfo;
  shareVisible: boolean;
  dataPipelineList?: ApiSideItem[] | undefined;
  dataPipelineData?: ApiDocNode[] | undefined;
  dataPipelineLoading?: boolean | undefined;
  expandIds: Array<string | null | undefined>;
  webhookList: ApiSideItem[];
  visibleAppKeys: string[];
  visibleSigns: string[];
  tabIndex: string;
  workflowAliasDialog: boolean;
  workflowAlias: string;
  alias?: string | undefined;
  dialogType?: string | undefined;
}
