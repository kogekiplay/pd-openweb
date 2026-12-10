import _, { find, get, includes } from 'lodash';
import moment from 'moment';
import { v4 as uuidv4 } from 'uuid';
import departmentAjax from 'src/api/department';
import organizeAjax from 'src/api/organize';
import { createRequestPool } from 'worksheet/api/standard';
import { getFilter } from 'worksheet/common/WorkSheetFilter/util';
import type { SetRowsFromStaticRowsParams } from 'worksheet/components/ChildTable/redux/actions';
import { RELATE_RECORD_SHOW_TYPE, SYSTEM_CONTROLS } from 'worksheet/constants/enum';
import { SYSTEM_CONTROL_WITH_UAID } from 'src/pages/widgetConfig/config/widget';
import { formatColumnToText } from 'src/utils/control';
import { browserIsMobile } from 'src/utils/common';
import {
  checkCellIsEmpty,
  controlState,
  getDefaultCount,
  getMapConfig,
  isEmptyValue,
  isRelateRecordTableControl,
  toFixed,
} from 'src/utils/control';
import { getDatePickerConfigs } from 'src/utils/controlCommon';
import type { RecordRow } from 'src/utils/controlTypes';
import { compatibleMDJS, getCurrentProject } from 'src/utils/project';
import { filterEmptyChildTableRows } from 'src/utils/recordRead';
import {
  isChildTableAction,
  isChildTableStore,
  isRelateRecordAction,
  isRelateRecordTableStore,
} from 'src/utils/subListStoreTypes';
import type { SubListStoreCall } from 'src/utils/subListStoreTypes';
import { FORM_ERROR_TYPE, FROM, SYSTEM_ENUM, TIME_UNIT } from './config';
import { checkRuleLocked } from './formUtils';
import {
  asyncUpdateMdFunction,
  calcDefaultValueFunction,
  checkValueByFilterRegex,
  formatSearchResultValue,
  getCurrentValue,
  getDynamicValue,
  handleDotAndRound,
  needsDefaultValueExecutor,
  needsPhoneValidation,
  onValidator,
  parseDateFormula,
  parseValueIframe,
  prepareDefaultValueExecutor,
  registerPhoneValidation,
} from './formUtils';
import { formatTimeValue, getItemFilters, getOtherWorksheetFieldValue } from './formUtils/helper';
import type { FormConditionRule } from './formUtils/types';
import type { FormQueryConfig } from './queryTypes';
import type { ControlValue, FormControl, FormError, SubListStore } from './types';
import { calcSubTotalCount, getArrBySpliceType, halfSwitchSize, isUnTextWidget } from './utils';
import { getRelateRecordRowIds } from 'src/utils/domain/control/value';

type Formula = typeof import('./formUtils/activeFormula');
type RelatedStores = typeof import('./formUtils/relatedStores');
type CurrencyWords = typeof import('src/utils/domain/control/currencyWords');
let formula: Formula | undefined;
let relatedStores: RelatedStores | undefined;
let currencyWords: CurrencyWords | undefined;
let pendingCurrencyWords: Promise<void> | undefined;

export function registerFormula(module: Formula) {
  formula = module;
}

export function registerRelatedStores(module: RelatedStores) {
  relatedStores = module;
}

export function registerCurrencyWords(module: CurrencyWords) {
  currencyWords = module;
}

function requiredCapabilities(
  controls: readonly FormControl[] = [],
  rules: readonly FormConditionRule[] = [],
) {
  let needsFormula = false;
  let needsRelatedStores = false;
  let needsCurrencyWords = false;
  // Setting a field from a business rule can invoke the same synchronous executor
  // even when none of the worksheet controls has its own default function.
  let hasDefaultFunction = rules.some(rule => rule.type === 0 && !rule.disabled && rule.ruleItems?.some(
    item => item.type === 9 && item.controls?.some(control => control.type === '1'),
  ));
  let hasPhoneField = false;
  const visited = new Set<FormControl>();
  const visit = (fields: readonly FormControl[]) => {
    for (const field of fields) {
      if (visited.has(field)) continue;
      visited.add(field);
      if (field.type === 3) hasPhoneField = true;
      if (field.type === 25) needsCurrencyWords = true;
      if (field.type === 31) needsFormula = true;
      if (field.type === 53 || (field.type !== 30 && field.advancedSetting?.['defaultfunc'])) hasDefaultFunction = true;
      if (field.type === 29 || field.type === 34) needsRelatedStores = true;
      if (field.type === 34 && field.relationControls) visit(field.relationControls);
    }
  };
  visit(controls);
  return {
    needsFormula: needsFormula && !formula,
    needsRelatedStores: needsRelatedStores && !relatedStores,
    needsCurrencyWords: needsCurrencyWords && !currencyWords,
    needsDefaultFunction: hasDefaultFunction && needsDefaultValueExecutor(),
    needsPhone: hasPhoneField && needsPhoneValidation(),
  };
}

export function needsDataFormatPreparation(
  controls?: readonly FormControl[],
  rules?: readonly FormConditionRule[],
) {
  return Object.values(requiredCapabilities(controls, rules)).some(Boolean);
}

export function prepareDataFormat(
  controls?: readonly FormControl[],
  rules?: readonly FormConditionRule[],
): Promise<void> | undefined {
  const { needsFormula, needsRelatedStores, needsPhone, needsCurrencyWords, needsDefaultFunction } =
    requiredCapabilities(controls, rules);
  const pending: Promise<void>[] = [];
  if (needsDefaultFunction) {
    const executor = prepareDefaultValueExecutor();
    if (executor) pending.push(executor);
  }
  if (needsFormula) pending.push(import('./formUtils/activeFormula').then(registerFormula));
  if (needsPhone) pending.push(import('ming-ui/components/PhoneNumberInput/util').then(registerPhoneValidation));
  if (needsRelatedStores) pending.push(import('./formUtils/relatedStores').then(registerRelatedStores));
  if (needsCurrencyWords) {
    pendingCurrencyWords ??= import(/* webpackChunkName: "form-currency-words" */ 'src/utils/domain/control/currencyWords')
      .then(registerCurrencyWords)
      .finally(() => { pendingCurrencyWords = undefined; });
    pending.push(pendingCurrencyWords);
  }
  return pending.length ? Promise.all(pending).then(() => undefined) : undefined;
}

function getRelatedStores() {
  if (!relatedStores) throw new Error('DataFormat related stores have not been loaded');
  return relatedStores;
}

export function getSubListErrorOfStore(...args: Parameters<RelatedStores['getSubListErrorOfStore']>) {
  return getRelatedStores().getSubListErrorOfStore(...args);
}

function parseNewFormula(data: FormControl[], currentItem: FormControl) {
  if (!formula) throw new Error('DataFormat formula support has not been loaded');
  return formula.parseNewFormula(data, currentItem);
}

/**
 * 自定义字段数据格式化
 * @param {string} projectId 网络id
 * @param {[]} data 数据源
 * @param {[]} rules 业务规则
 * @param {boolean} isCreate 是否创建
 * @param {boolean} disabled 是否全部禁用
 * @param {boolean} ignoreLock 去除锁定
 * @param {boolean} isRecordLock 记录锁定
 * @param {boolean} ignoreRequired 去除其他选项的必填
 * @param {boolean} verifyAllControls 验证所有可见控件
 * @param {string} recordCreateTime 记录创建时间，编辑的时候会用到
 * @param {string} masterRecordRowId 主记录的id 编辑时用的
 * @param {[]} masterData 主记录的数据源
 * @param {number} from 来源参考config.js中的FROM
 * @param {[]} searchConfig 查询的配置
 * @param {object} embedData 嵌入参数
 * @param {function} onAsyncChange 异步更新
 * @param {function} updateLoadingItems 异步更新的控件更新父级 子表用
 * @param {function} activeTrigger 主动触发保存 汇总字段这类引起的
 * @param {[]} currentRuleControlIds 当前页面正更新字段用于业务规则设置字段值
 */
/**
 * DataFormat 的构造入参。
 * 全部可选：各调用方按场景传子集（新建表单、子表、工作流节点、公开表单各不相同），
 * 缺省值都写在解构里。
 */
interface DataFormatOptions {
  projectId?: string | undefined;
  isCharge?: boolean | undefined;
  appId?: string | undefined;
  worksheetId?: string | undefined;
  recordId?: string | undefined;
  instanceId?: string | undefined;
  workId?: string | undefined;
  /** 是否在初始化表单时创建子表行存储。 */
  setSubListStore?: boolean | undefined;
  requestPool?: ReturnType<typeof createRequestPool> | undefined;
  abortController?: AbortController | undefined;
  data?: FormControl[] | undefined;
  rules?: FormConditionRule[] | undefined;
  /** 构造时就同步初始化 store，而不是等第一次读 */
  forceSync?: boolean | undefined;
  isCreate?: boolean | undefined;
  disabled?: boolean | undefined;
  ignoreLock?: boolean | undefined;
  ignoreRequired?: boolean | undefined;
  verifyAllControls?: boolean | undefined;
  noAutoSubmit?: boolean | undefined;
  waitForPendingSearchRequests?: boolean;
  recordCreateTime?: string | undefined;
  masterRecordRowId?: string | undefined;
  masterData?: ControlValue | undefined;
  /** 见 core/config 的 FROM */
  from?: number | undefined;
  isDraft?: boolean | undefined;
  storeCenter?: Record<string, SubListStore> | undefined;
  loadRowsWhenChildTableStoreCreated?: boolean | undefined;
  searchConfig?: FormQueryConfig[] | undefined;
  embedData?: Record<string, ControlValue> | undefined;
  ignoreHiddenRequired?: boolean | undefined;
  onAsyncChange?: ((...args: ControlValue[]) => ControlValue) | undefined;
  updateLoadingItems?: ((...args: ControlValue[]) => ControlValue) | undefined;
  activeTrigger?: ((...args: ControlValue[]) => ControlValue) | undefined;
}

export default class DataFormat {
  // 下面这些字段全部只在构造函数或各方法里用 this.x = ... 赋值。
  // TS 不把构造函数赋值当作字段声明，不写这几行每次读取都报 TS2339 ——
  // 本文件因此产生 205 条诊断，是全仓单文件最高的一处。
  // declare 是纯类型声明，babel 的 TS preset 整行擦除，运行时零影响。
  // 这几个的来源（构造入参）本来就是可选的：子表、工作流节点、公开表单各传一部分。
  // 字段类型要跟着如实可选，不然构造函数里赋值就是 TS2322。
  declare appId?: string | undefined;
  declare projectId?: string | undefined;
  declare worksheetId?: string | undefined;
  declare recordId?: string | undefined;
  declare instanceId?: string | undefined;
  declare workId?: string | undefined;
  declare masterRecordRowId?: string | undefined;
  declare recordCreateTime?: string | undefined;
  /** 调试用：recordId + 随机数，区分同一条记录的多个实例 */
  declare _debug_flag: string;

  declare isCharge?: boolean | undefined;
  declare disabled?: boolean | undefined;
  declare noAutoSubmit?: boolean | undefined;
  declare isDraft: boolean;
  declare isMobile: boolean;
  declare loadRowsWhenChildTableStoreCreated: boolean;
  declare mobileCheckRuleLocked: boolean;
  /** 表单来源场景，见 core/config 的 FROM */
  declare from: number;

  /** 表单的全部控件 */
  declare data: FormControl[];
  /** 主记录的数据，子表/关联表回填时用 */
  declare masterData: ControlValue;
  /** 嵌入场景透传的外部数据 */
  declare embedData: Record<string, ControlValue>;
  declare searchConfig: FormQueryConfig[];

  declare controlIds: string[];
  declare ruleControlIds: string[];
  declare currentRuleControlIds: string[];
  declare errorItems: FormError[];
  /** controlId -> 是否正在加载 */
  declare loadingInfo: Record<string, boolean>;
  declare pendingSearchRequests: Map<string | undefined, number> | undefined;
  /** 正在异步求值的控件 */
  declare asyncControls: Record<string, ControlValue>;
  /** 子表 store 的集中存放处 */
  declare storeCenter: Record<string, SubListStore>;
  /** 规则求值时的调用栈，用来挡住循环依赖 */
  declare loopList: ControlValue[];

  declare abortController?: AbortController | undefined;
  declare requestPool: ReturnType<typeof createRequestPool>;
  declare debounceMap: Map<string, (...args: ControlValue[]) => Promise<ControlValue>>;
  declare debounceByKey: (
    fn: (...args: ControlValue[]) => ControlValue,
    wait: number,
  ) => (key: string, ...args: ControlValue[]) => Promise<ControlValue>;
  declare debounceGetFilterRowsData: (key: string, ...args: ControlValue[]) => Promise<ControlValue>;

  // 返回值在调用点会被读（形如 !res），所以不能标 void
  declare onAsyncChange: (...args: ControlValue[]) => ControlValue;
  declare updateLoadingItems: (...args: ControlValue[]) => ControlValue;
  declare activeTrigger: (...args: ControlValue[]) => ControlValue;

  constructor({
    projectId = '',
    isCharge,
    appId,
    worksheetId,
    recordId,
    instanceId,
    workId,
    setSubListStore,
    requestPool,
    abortController,
    data = [],
    rules = [],
    forceSync = false,
    isCreate = false,
    disabled = false,
    ignoreLock = false,
    ignoreRequired = false,
    verifyAllControls = false,
    noAutoSubmit = false,
    waitForPendingSearchRequests = false,
    recordCreateTime = '',
    masterRecordRowId = '',
    masterData,
    from = FROM.DEFAULT,
    isDraft = false,
    storeCenter,
    loadRowsWhenChildTableStoreCreated = false,
    searchConfig = [],
    embedData = {},
    ignoreHiddenRequired = false,
    onAsyncChange = () => {},
    updateLoadingItems = () => {},
    activeTrigger = () => {},
  }: DataFormatOptions) {
    this.abortController = abortController;
    this.disabled = disabled;
    this.isCharge = isCharge;
    this.noAutoSubmit = noAutoSubmit;
    this.appId = appId;
    this.projectId = projectId;
    this.worksheetId = worksheetId;
    this.recordId = recordId;
    this._debug_flag = [recordId, Math.random()].join('-');
    this.instanceId = instanceId;
    this.workId = workId;
    this.masterRecordRowId = masterRecordRowId;
    this.data = data.map(c => {
      const item = _.cloneDeep({ ...c, store: undefined });

      if (item.type === 53 && item.dataSource) {
        item.advancedSetting = { ...item.advancedSetting, defaultfunc: item.dataSource, defaulttype: '1' };
      }

      return item;
    });
    this.masterData = masterData;
    this.embedData = embedData;
    this.loadingInfo = {};
    this.controlIds = [];
    this.ruleControlIds = [];
    this.currentRuleControlIds = [];
    this.errorItems = [];
    this.recordCreateTime = recordCreateTime;
    this.from = from;
    this.isDraft = isDraft;
    this.searchConfig = searchConfig;
    this.pendingSearchRequests = waitForPendingSearchRequests ? new Map() : undefined;
    this.onAsyncChange = (...args) => {
      onAsyncChange(...args, this);
    };

    this.updateLoadingItems = updateLoadingItems;
    this.activeTrigger = activeTrigger;
    this.loopList = [];
    this.isMobile = browserIsMobile();
    this.loadRowsWhenChildTableStoreCreated = loadRowsWhenChildTableStoreCreated;
    this.mobileCheckRuleLocked = false;

    this.requestPool = requestPool || createRequestPool({ abortController });
    this.debounceMap = new Map();
    this.debounceByKey = (fn, wait) => {
      const { debounceMap } = this;

      return (key, ...args) => {
        let schedule = debounceMap.get(key);
        if (!schedule) {
          let invalidate: (() => void) | undefined;
          const run = _.debounce(
            async (
              current: () => void,
              resolve: (result: ControlValue) => void,
              reject: (reason: unknown) => void,
              args: ControlValue[],
            ) => {
              try {
                resolve(await fn(...args));
              } catch (error) {
                reject(error);
              } finally {
                if (invalidate === current) debounceMap.delete(key);
              }
            },
            wait,
          );

          schedule = (...args) =>
            new Promise((resolve, reject) => {
              invalidate?.();
              const current = () => resolve(null);
              invalidate = current;
              run(current, resolve, reject, args);
            });
          debounceMap.set(key, schedule);
        }

        return schedule(...args);
      };
    };

    this.debounceGetFilterRowsData = this.debounceByKey(this.getFilterRowsData, 100);
    const departmentIds: string[] = [];
    const locationIds: string[] = [];
    const organizeIds: string[] = [];
    const isInit = true;
    this.storeCenter = storeCenter || {};

    const initStore = () => {
      this.data.forEach(item => {
        if (item.hidden) return;

        if (item.storeFromDefault) {
          item.store = item.storeFromDefault;
          delete item.storeFromDefault;
        } else if (item.type === 34 && setSubListStore && !item.store) {
          item.store = this.getControlStore(item);
        } else if (
          !this.isMobile &&
          item.type === 29 &&
          includes(['2', '5', '6'], get(item, 'advancedSetting.showtype')) &&
          !item.store
        ) {
          item.store = this.getControlStore(item);
        }

        try {
          if (item.store) {
            item.store.setLoadingInfo = (key: string, status: boolean) => {
              this.loadingInfo[key] = status;
              this.updateLoadingItems(this.loadingInfo, true);
            };
          }
        } catch (err) {
          console.error('init store fail!', err);
        }
      });
    };

    if (forceSync) {
      initStore();
    }

    // 新建初始化
    if (isCreate) {
      function isRelateRecordWithStaticValue(control: FormControl) {
        return (
          control.type === 29 && (_.get(control, 'advancedSetting.defsource') || '').startsWith('[{"staticValue":')
        );
      }

      const dataForInit = this.data
        .filter(isRelateRecordWithStaticValue)
        .concat(this.data.filter(c => !isRelateRecordWithStaticValue(c)));
      dataForInit.forEach(item => {
        if (item.value) {
          this.updateDataSource({ controlId: item.controlId, value: item.value, notInsertControlIds: true, isInit });
        } else if (item.advancedSetting && item.advancedSetting.defaultfunc && item.type !== 30) {
          if (_.get(safeParse(item.advancedSetting?.defaultfunc), 'type') === 'javascript') {
            asyncUpdateMdFunction({
              formData: this.data,
              fnControl: item,
              update: (v: ControlValue) => {
                this.updateDataSource({
                  controlId: item.controlId,
                  value: v,
                  isInit,
                  isDefaultValue: true,
                });
                this.onAsyncChange({
                  controlId: item.controlId,
                  value: v,
                });
              },
            });
          } else {
            const value = calcDefaultValueFunction({
              formData: this.data,
              fnControl: item,
            });

            if (value) {
              this.updateDataSource({
                controlId: item.controlId,
                value,
                isInit,
                isDefaultValue: true,
              });
            }
          }
        } else if (item.advancedSetting && item.advancedSetting.defsource && item.type !== 30) {
          const value = getDynamicValue(this.data, item, this.masterData);

          if (this.isMobile && item.type === 29 && _.isString(value) && _.isEmpty(JSON.parse(value))) {
            this.updateDataSource({
              controlId: item.controlId,
              value: null,
              isInit,
              isDefaultValue: true,
            });
          } else if (value) {
            if (((item.type === 29 && isRelateRecordTableControl(item)) || item.type === 34) && !forceSync) {
              setTimeout(() => {
                this.updateDataSource({
                  controlId: item.controlId,
                  value,
                  isInit,
                  isDefaultValue: true,
                });
              }, 0);
            } else {
              this.updateDataSource({
                controlId: item.controlId,
                value,
                isInit,
                isDefaultValue: true,
              });
            }
          }
        } else if (
          item.type === 38 &&
          item.enumDefault === 3 &&
          item.sourceControlId &&
          item.sourceControlId[0] !== '$'
        ) {
          const unit = (TIME_UNIT[Number(item.unit) as keyof typeof TIME_UNIT] || 'd') as moment.unitOfTime.Diff &
            moment.unitOfTime.StartOf;
          const today = moment().startOf(unit);
          const time = moment(item.sourceControlId);

          if (item.advancedSetting?.dateformulatype === '1' || _.isUndefined(item.advancedSetting?.dateformulatype)) {
            item.value = String(Math.floor(moment(time).diff(today, unit)));
          } else {
            item.value = String(Math.floor(moment(today).diff(time, unit)));
          }
        }

        // 部门控件默认值当前用户
        if (item.type === 27 && item.advancedSetting?.defsource) {
          safeParse(item.advancedSetting?.defsource)
            .filter((obj: ControlValue) => obj.isAsync && obj.staticValue)
            .forEach((obj: ControlValue) => {
              // 当前用户所在的部门
              if (_.includes(['current', 'user-departments'], safeParse(obj.staticValue).departmentId)) {
                departmentIds.push(item.controlId as string);
              }
            });
        }

        // 组织角色控件默认值当前用户所在组织角色
        if (item.type === 48 && item.advancedSetting?.defsource) {
          safeParse(item.advancedSetting?.defsource)
            .filter((obj: ControlValue) => obj.isAsync && obj.staticValue)
            .forEach((obj: ControlValue) => {
              // 当前用户所在的部门
              if (_.includes(['current', 'user-role'], safeParse(obj.staticValue).organizeId)) {
                organizeIds.push(item.controlId as string);
              }
            });
        }

        // 定位控件默认选中当前位置
        if (item.type === 40 && item.advancedSetting?.defsource && controlState(item, this.from).visible) {
          if (_.get(safeParse(item.advancedSetting?.defsource), '0.cid') === 'current-location') {
            locationIds.push(item.controlId as string);
          }
        }

        // 公式设置视为0配置
        if (item.type === 31 && item.advancedSetting && item.advancedSetting.nullzero === '1') {
          this.updateDataSource({ controlId: item.controlId, value: item.value, isInit });
        }
      });
    }

    // store 挂载
    if (!forceSync) {
      initStore();
    }

    if (!(isCreate || ignoreLock) && checkRuleLocked(rules, this.data, _.get(this.embedData, 'recordId'))) {
      disabled = true;
      this.mobileCheckRuleLocked = true;
    }

    // 这一趟把 advancedSetting 统一补成 {}。上面 isCreate 初始化块跑在它【之前】，
    // 所以那里读 item.advancedSetting.x 必须用可选链 —— 不是防御性编程，是顺序问题。
    this.data.forEach(item => {
      item.advancedSetting = item.advancedSetting || {};
      item.dataSource = item.dataSource || '';
      item.disabled = (item.ignoreDisabled ? false : !!disabled) || item.disabled;
      item.controlPermissions =
        item.type === 52 ? _.replace(item.controlPermissions || '111', /^(.)(.)/, '$1' + '1') : item.controlPermissions;
      item.fieldPermission = _.includes(SYSTEM_ENUM, item.controlId)
        ? '0' + (item.fieldPermission || '111').slice(-2)
        : item.type === 52 && ((instanceId && workId) || _.get(window, 'shareState.isPublicWorkflowRecord'))
          ? _.replace(item.fieldPermission || '111', /^(.)(.)/, '$1' + '1')
          : item.fieldPermission;
      item.defaultState = {
        required: item.required,
        controlPermissions: item.controlPermissions,
        fieldPermission: item.fieldPermission,
        showControls: item.showControls,
      };
      (item.relationControls || []).forEach(c => {
        c.defaultState = {
          required: c.required,
          controlPermissions: c.controlPermissions,
          fieldPermission: c.fieldPermission,
        };
      });

      // 处理老数据关联列表去除必填
      if (item.type === 29 && item.advancedSetting?.showtype === '2') {
        item.required = false;
      }

      // 备注控件处理数据
      if (item.type === 10010) {
        item.disabled = true;
        item.value = item.dataSource;
      }

      // 嵌入iframe
      if (item.type === 45) {
        if (item.enumDefault === 1 && item.dataSource) {
          item.value = parseValueIframe(this.data, item, this.masterData, this.embedData);
        }
      }

      // h5禁用自由链接
      if (item.type === 21 && this.isMobile) {
        item.disabled = true;
      }

      // 兼容老数据没有size的情况
      if (!item.size) {
        item.size = halfSwitchSize(item, from);
      }

      // 业务规则设置只读所有字段时，更改disable状态与H5呈现/编辑状态冲突，导致只读所有字段时子表快速编辑检查项只读无效
      if (this.isMobile && item.type === 34) {
        item.mobileCheckRuleLocked = this.mobileCheckRuleLocked;
      }

      const { errorType, errorText } = onValidator({
        item,
        data,
        masterData,
        ignoreRequired,
        verifyAllControls,
        appId: _.get(masterData, 'appId') || this.appId,
      });
      const ignoreError =
        ignoreHiddenRequired && errorType === FORM_ERROR_TYPE.REQUIRED && !controlState(item, from).visible;

      if (item === this.getControlById(item.controlId) && errorType && !ignoreError) {
        _.remove(this.errorItems, obj => obj.controlId === item.controlId);
        this.errorItems.push({
          controlId: item.controlId,
          errorType,
          errorText,
          showError: false,
        });
      }
    });

    // 获取当前用户所在的部门
    this.getCurrentDepartment(departmentIds);
    // 获取当前位置
    this.getCurrentLocation(locationIds);
    // 获取当前用户所在组织角色
    this.getCurrentOrgRole(organizeIds);

    //新建记录初始时,固定值全走
    if (this.searchConfig.length > 0 && isCreate) {
      this.updateDataBySearchConfigs({ searchType: 'init' });
    }
  }

  getControlStore(control: FormControl): SubListStore | undefined {
    const { appId, recordId, instanceId, workId, worksheetId, from, loadRowsWhenChildTableStoreCreated } = this;
    const controlId = control.controlId;
    if (!controlId) return undefined;
    let store = this.storeCenter[controlId];

    if (store) {
      return store;
    }

    if (control.type === 34) {
      store = getRelatedStores().generateSubListStore(control, {
        from,
        isCharge: this.isCharge,
        appId,
        relationWorksheetId: worksheetId,
        recordId,
        instanceId,
        workId,
        masterData: {
          worksheetId,
          recordId,
          appId,
          formData: this.data
            .map(c =>
              _.pick(c, [
                'controlId',
                'type',
                'value',
                'options',
                'attribute',
                'enumDefault',
                'sourceControl',
                'sourceControlType',
              ]),
            )
            .filter(c => !!c.value),
        },
        DataFormat,
      });
      // 需在 initAndLoadRows 之前挂上，否则 init 同步段里的 loading 打标全部落空，
      // 保存不会等待预取完成，行内必填校验会在 rows 未返回时空转放过。
      store.setLoadingInfo = (key: string, status: boolean) => {
        this.loadingInfo[key] = status;
        this.updateLoadingItems(this.loadingInfo, true);
      };

      // 不可见的子表在 getSubmitDataAction 里按 controlState().visible 被排除在校验之外，
      // 为校验而做的预取对它没有意义，还会把保存挂在无谓的 loadRows_ 等待上。
      const subListNeedValidate =
        (control.required || find(control.relationControls, c => c.required)) && controlState(control, from).visible;

      if (loadRowsWhenChildTableStoreCreated || (subListNeedValidate && !!recordId)) {
        store
          .initAndLoadRows({
            worksheetId: this.worksheetId,
            recordId,
            controlId: control.controlId,
          })
          .catch(error => console.error(error));
      }
    } else if (control.type === 29) {
      store = getRelatedStores().generateRelateRecordTableStore(control, {
        appId,
        from,
        isCharge: this.isCharge,
        recordId,
        allowEdit: !this.disabled,
        worksheetId,
        formData: this.data,
        instanceId,
        workId,
      });
    }

    // generateRelateRecordTableStore
    if (!store) {
      console.error('create store fail!');
      return undefined;
    }

    this.storeCenter[controlId] = store;
    return store;
  }

  /**
   * 直接更新字段值，不触发任何其他逻辑
   */
  setControlItemValue(controlId?: string, value?: ControlValue) {
    const targetControl = find(this.data, { controlId });

    if (targetControl) {
      targetControl.value = value;
    }
  }

  /**
   * 更新数据
   */
  updateDataSource({
    controlId,
    value,
    notInsertControlIds = false,
    removeUniqueItem = (_controlId?: string) => {},
    data,
    isInit = false,
    isDefaultValue = false,
    searchByChange = false,
    userTriggerChange = false,
    ignoreSearch = false, // 禁止触发查询工作表
  }: {
    controlId?: string | undefined;
    value?: ControlValue | undefined;
    notInsertControlIds?: boolean | undefined;
    removeUniqueItem?: ((controlId?: string) => void) | undefined;
    /** 直接给出整份控件数据（子表回填等场景），不传则用 this.data */
    data?: FormControl[] | undefined;
    isInit?: boolean | undefined;
    isDefaultValue?: boolean | undefined;
    searchByChange?: boolean | undefined;
    userTriggerChange?: boolean | undefined;
    ignoreSearch?: boolean | undefined;
  }) {
    this.asyncControls = {};

    try {
      const updateSource = (
        controlId?: string,
        value?: ControlValue,
        currentSearchByChange?: boolean,
        currentIgnoreSearch?: boolean,
      ) => {
        const targetControl = this.getControlById(controlId);

        (targetControl ? [targetControl] : []).forEach(item => {
          if (item.controlId === controlId) {
            // 子表被动赋值
            if (item.type === 34 && !item.isSubList && isChildTableStore(item.store)) {
              const childStore = item.store;
              let loading = true;

              try {
                loading = childStore.getState().baseLoading;
              } catch (err) {
                console.log(err);
              }

              // 下面按分支往上挂 staticRows / type / isSetValueFromEvent…，所以得标出完整的入参类型
              const params: SetRowsFromStaticRowsParams = {
                recordId: this.recordId,
                masterData: {
                  worksheetId: this.worksheetId,
                  appId: this.appId,
                  formData: this.data,
                },
                abortController: this.abortController,
              };

              if (_.get(value, 'action') === 'append') {
                params.staticRows = value.rows.filter((i: ControlValue) => !i.rowid);
                params.type = 'append';
              } else if (_.get(value, 'action') === 'clearAndSet') {
                params.staticRows = value.rows;
                params.isSetValueFromEvent = value.isSetValueFromEvent;
                params.isSetValueFromRule = value.isSetValueFromRule;
                if (_.isEmpty(value.rows)) {
                  childStore.dispatch({
                    type: 'DELETE_ALL',
                  });
                }

                item.value = '';
              } else if (typeof value === 'string' && !_.isEmpty(safeParse(value))) {
                const parsedRows = safeParse(value);
                params.staticRows = parsedRows;
              }

              if (params.staticRows) {
                const hasRequiredError = find(this.errorItems, {
                  controlId: item.controlId,
                  errorType: FORM_ERROR_TYPE.REQUIRED,
                });

                if (hasRequiredError) {
                  _.remove(this.errorItems, obj => obj.controlId === item.controlId);
                }

                if (loading || (get(value, 'fireWhenLoaded') && this.recordId && !childStore.getState().base.loaded)) {
                  (get(value, 'fireWhenLoaded') && this.recordId && !childStore.getState().base.loaded
                    ? childStore.waitListForLoadRows
                    : childStore.waitList
                  ).push(() => {
                    getRelatedStores().setRowsFromStaticRows({
                      ...params,
                      triggerSubListControlValueChange: (controlValue: ControlValue) => {
                        this.updateDataSource({
                          controlId: item.controlId,
                          value: controlValue,
                        });
                        this.onAsyncChange({
                          controlId: item.controlId,
                          value: controlValue,
                        });
                      },
                    })(childStore.getState, childStore.dispatch, DataFormat);
                  });
                  if (!childStore.initialized) {
                    childStore.init({ noMountInit: true }).catch(error => console.error(error));
                  }
                } else {
                  getRelatedStores().setRowsFromStaticRows(params)(childStore.getState, childStore.dispatch, DataFormat);
                }

                this.controlIds.push(controlId as string);
                return;
              }
            }

            // 表单内关联表格组件被动赋值
            if (
              !this.isMobile &&
              (!this.recordId || String(RELATE_RECORD_SHOW_TYPE.TABLE) === item.advancedSetting?.showtype) &&
              item.type === 29 &&
              isRelateRecordTableStore(item.store) &&
              !item.isSubList &&
              includes(
                [
                  String(RELATE_RECORD_SHOW_TYPE.TABLE),
                  String(RELATE_RECORD_SHOW_TYPE.TAB_TABLE),
                  String(RELATE_RECORD_SHOW_TYPE.LIST),
                ],
                item.advancedSetting?.showtype,
              )
            ) {
              if (String(value || '').startsWith('[')) {
                try {
                  const records: RecordRow[] = safeParse(value, 'array').filter(
                    (r: ControlValue) => r.sid || r.sourcevalue,
                  );
                  item.store.dispatch({
                    type: 'DELETE_ALL',
                  });
                  item.store.dispatch({
                    type: 'APPEND_RECORDS',
                    recordId: this.recordId,
                    records: records.map((r: ControlValue) => r.row || safeParse(r.sourcevalue)),
                  });
                  value = records.length || '';
                  item.store.dispatch({
                    type: 'UPDATE_TABLE_STATE',
                    value: { count: records.length },
                  });
                } catch (err) {
                  console.log(err);
                  value = '';
                }
              } else if (value === 'deleteRowIds: all') {
                item.store.dispatch({
                  type: 'DELETE_ALL',
                });
                item.store.dispatch({
                  type: 'UPDATE_RECORDS',
                  records: [],
                });
                value = '';
              }
            }

            if (item.type === 29 && (value === 'deleteRowIds: all' || checkCellIsEmpty(value))) {
              const keepRowIds = getRelateRecordRowIds(item.value);
              if (keepRowIds.length) {
                item.keepShowRowIds = _.uniq((item.keepShowRowIds || []).concat(keepRowIds));
              }
            }

            item.value = value;

            // 数值进度区间控制
            if (item.type === 6 && _.get(item, 'advancedSetting.showtype') === '2' && !isEmptyValue(value)) {
              const maxCount = parseFloat(_.get(item, 'advancedSetting.max') || '100');
              const minCount = parseFloat(_.get(item, 'advancedSetting.min') || '0');
              if (parseFloat(value || 0) < minCount) item.value = minCount;
              if (parseFloat(value || 0) > maxCount) item.value = maxCount;
            }

            // 成员控件
            if (item.type === 26 && value && item.advancedSetting?.checkusertype === '1') {
              const filterValues = safeParse(value || '[]').filter((v: { accountId?: string } = {}) => {
                const result = (v.accountId || '').startsWith('a#');
                return item.advancedSetting?.usertype === '2' ? result : !result;
              });
              item.value = _.isEmpty(filterValues) ? '' : JSON.stringify(filterValues);
            }

            // 等级控件
            if (item.type === 28) {
              const maxCount = (item.advancedSetting || {}).max || (item.enumDefault === 1 ? 5 : 10);
              item.value = Math.min(parseInt(String(Number(value || 0))), Number(maxCount));
            }

            // 定位各端统一保留6位小数
            if (item.type === 40 && value) {
              const locationValue = safeParse(value);
              item.value = JSON.stringify({
                ...locationValue,
                x: parseFloat(toFixed(locationValue.x, 6)),
                y: parseFloat(toFixed(locationValue.y, 6)),
              });
            }

            // 关联记录、级联被引用为默认值
            if (item.type === 29 || item.type === 35) {
              this.getCurrentRelateData(item);
            }

            // 日期
            if (_.includes([15, 16], item.type) && value) {
              const { formatMode } = getDatePickerConfigs(item);
              item.value = moment(value, formatMode).format(item.type === 15 ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss');
            }

            // 工作表查询
            const needSearch = this.getFilterConfigs(item, 'onBlur');

            if (!currentIgnoreSearch && (currentSearchByChange ? isUnTextWidget(item) : needSearch.length > 0)) {
              this.updateDataBySearchConfigs({ control: item, searchType: 'onBlur' });
            }

            // 字段被引用，限制输入格式重新校验
            this.checkFilterRegex(item);

            removeUniqueItem(controlId);
            _.remove(this.errorItems, obj => obj.controlId === item.controlId && !obj.errorMessage);

            const { errorType, errorText } = onValidator({
              item,
              data: this.data,
              masterData: this.masterData,
              verifyAllControls: this.from === 21 && !this.isMobile ? true : undefined,
              appId: _.get(this.masterData, 'appId') || this.appId,
            });

            if (errorType) {
              this.errorItems.push({
                controlId: item.controlId,
                errorType,
                errorText,
                showError: true,
              });
            }

            //规则变更id集合
            if (!_.includes(this.ruleControlIds, controlId) && !isInit) {
              this.ruleControlIds.push(controlId as string);
            }

            // 业务规则当前单次操作变更id集合，包含默认值初始化产生的变更
            if (!_.includes(this.currentRuleControlIds, controlId) && (!isInit || isDefaultValue)) {
              this.currentRuleControlIds.push(controlId as string);
            }

            // 变更控件的id集合
            if (
              !_.includes([25, 30, 31, 32, 33], item.type) &&
              !_.includes(this.controlIds, controlId) &&
              !notInsertControlIds
            ) {
              this.controlIds.push(controlId as string);
              this.activeTrigger();
            }
          }
        });
      };

      const updateControlData = (controlId?: string, data?: ControlValue) => {
        const targetControl = this.getControlById(controlId);
        if (targetControl) {
          targetControl.data = data;
        }
      };

      const depthUpdateData = (controlId: string, depth: number, value?: ControlValue) => {
        // _.find 类型上是 FormControl | undefined。取不到时下面几十处读取会直接抛，
        // 而整个 updateSource 外面有 try/catch，会打出 'UpdateSource Error' ——
        // 这是现有的、能被观察到的失败方式。这里断言非空是为了【保持】它，
        // 不要改成可选链或提前 return，那会把这个错误静默掉。
        const currentItem = _.find(this.data, item => item.controlId === controlId) as FormControl;
        let currentSearchByChange = depth === 0 ? searchByChange : false;
        let currentIgnoreSearch = depth === 0 ? ignoreSearch : false;

        // onChange主动更新，清空循环列表
        if (currentSearchByChange || userTriggerChange) {
          this.loopList = [];
          this.currentRuleControlIds = [];
        }

        // 最多递归5层
        if (depth > 5) {
          updateSource(controlId, '');
          return;
        }

        // 更新当前的控件值
        if (value === undefined) {
          //由默认值等引起的更新
          currentSearchByChange = false;
          currentIgnoreSearch = false;
          // 大写金额控件
          if (currentItem.type === 25) {
            const relateControl = _.find(
              this.data,
              item => item.controlId === String(currentItem.dataSource).slice(1, -1),
            );
            if (!currencyWords) throw new Error('DataFormat currency words have not been loaded');
            value = currencyWords.formatNumberToWords(currentItem, relateControl);
          }

          // 他表字段
          if (currentItem.type === 30) {
            value = getOtherWorksheetFieldValue({
              data: this.data,
              dataSource: currentItem.dataSource,
              sourceControlId: currentItem.sourceControlId,
            });
          }

          // 公式控件
          if (currentItem.type === 31) {
            const formulaResult = parseNewFormula(this.data, currentItem);
            value = formulaResult.error || formulaResult.columnIsUndefined ? '' : formulaResult.result;
          }

          // 文本组合处理
          if (currentItem.type === 32) {
            value = String(currentItem.dataSource).replace(/\$.+?\$/g, (matched: string) => {
              const controlId = (matched.match(/\$(.+?)\$/) || [])[1];
              let singleControl = _.find(this.data, item => item.controlId === controlId);
              if (!singleControl && controlId === 'rowid') return this.recordId || '';

              if (!singleControl) {
                return '';
              }

              // 公式
              if (singleControl.type === 31) {
                let formulaResult = parseNewFormula(this.data, singleControl);

                if (formulaResult.columnIsUndefined) {
                  return '';
                }

                // 文本组合涉及百分比公式，特殊处理
                if (
                  singleControl.advancedSetting &&
                  singleControl.advancedSetting.numshow === '1' &&
                  formulaResult.result
                ) {
                  formulaResult.result = parseFloat(String(formulaResult.result)) * 100;
                }

                return formulaResult.error || _.isNull(formulaResult.result)
                  ? ''
                  : `${formulaResult.result}${singleControl.unit}`;
              }

              return formatColumnToText(singleControl, true, true, { doNotHandleTimeZone: true });
            });
          }

          // 日期公式控件
          if (currentItem.type === 38) {
            value = parseDateFormula(this.data, currentItem, this.recordCreateTime);
          }

          // 动态默认值 函数
          if (currentItem.advancedSetting && currentItem.advancedSetting.defaultfunc && currentItem.type !== 30) {
            delete currentItem.advancedSetting.defsource;
            // 导入且已有值时保留导入值，不被函数默认值覆盖（与动态默认值 defsource 保持一致）
            // 用 checkCellIsEmpty 判空：关联记录等类型的空值是 '[]' 这类真值字符串，
            // 不能直接用 currentItem.value 判断，否则空的导入项会被误判为“有值”而阻止默认值重算
            // 排除 type 53：公式控件在构造时被伪装成 defaultfunc（见本文件顶部 data.map），它是纯计算字段，
            // 导入带进来的值不是用户输入，必须始终跟随依赖重算；否则首遍算出的值（如依赖字段尚未异步回填时）
            // 会被守卫当作“导入值”保留，导致依赖二次更新后公式不再重算而停在旧值
            if (currentItem.type !== 53 && currentItem.isImportFromExcel && !checkCellIsEmpty(currentItem.value)) {
              value = currentItem.value;
            } else if (_.get(safeParse(currentItem.advancedSetting.defaultfunc), 'type') === 'javascript') {
              asyncUpdateMdFunction({
                formData: this.data,
                fnControl: currentItem,
                update: (v: ControlValue) => {
                  this.updateDataSource({
                    controlId: currentItem.controlId,
                    value: v,
                  });
                  this.onAsyncChange({
                    controlId: currentItem.controlId,
                    value: v,
                  });
                },
              });
              return;
            } else {
              value = calcDefaultValueFunction({
                formData: this.data,
                fnControl: currentItem,
              });
            }
          }

          // 动态默认值
          if (currentItem.advancedSetting && currentItem.advancedSetting.defsource && currentItem.type !== 30) {
            // 用 checkCellIsEmpty 判空：关联记录等类型的空值是 '[]' 这类真值字符串，
            // 直接用 currentItem.value 会把空的导入项误判为“有值”，导致关联记录详情异步回填后默认值不再重算
            if (currentItem.isImportFromExcel && !checkCellIsEmpty(currentItem.value)) {
              value = currentItem.value;
            } else {
              value = getDynamicValue(this.data, currentItem, this.masterData);
            }
          }

          // 嵌入控件
          if (currentItem.type === 45) {
            if (currentItem.enumDefault === 1 && currentItem.dataSource) {
              value = parseValueIframe(this.data, currentItem, this.masterData, this.embedData);
            }
          }

          // 触发子表条码更新
          if (currentItem.type === 47 && currentItem.isSubList) {
            value = Math.random();
          }

          // 汇总
          if (currentItem.type === 37) {
            if (
              currentItem.advancedSetting &&
              currentItem.advancedSetting.filters &&
              currentItem.advancedSetting.filters !== '[]'
            ) {
              return;
            }

            const sourceSheetControl = _.find(
              this.data,
              item => item.controlId === String(currentItem.dataSource).slice(1, -1),
            );

            if (!sourceSheetControl) {
              return;
            }

            let records: RecordRow[] = [];

            try {
              if (sourceSheetControl.type === 29) {
                try {
                  if (isRelateRecordTableStore(sourceSheetControl.store)) {
                    const state = sourceSheetControl.store.getState();
                    records = this.recordId
                      ? state.records.concat(get(state, 'changes.addedRecords') || [])
                      : state.records;
                  } else if (_.isArray(sourceSheetControl.value)) {
                    records = sourceSheetControl.value;
                  } else if (sourceSheetControl.data) {
                    records = sourceSheetControl.data;
                  } else {
                    let parsedValue = safeParse(sourceSheetControl.value);

                    if (_.isArray(parsedValue)) {
                      records = parsedValue;
                    }
                  }
                } catch (err) {
                  console.log(err);
                }
              } else if (sourceSheetControl.type === 34) {
                if (isChildTableStore(sourceSheetControl.store)) {
                  records = sourceSheetControl.store.getState().rows || [];
                } else {
                  records = sourceSheetControl.value.rows || [];
                }

                records = filterEmptyChildTableRows(records);
              }
            } catch (err) {
              console.error(err);
            }

            if (!currentItem.sourceControlId) {
              // 记录数量
              value = records.length;
            } else {
              const sourceControl = _.find(
                (sourceSheetControl.relationControls || []).concat(SYSTEM_CONTROL_WITH_UAID),
                c => c.controlId === currentItem.sourceControlId,
              );

              if (sourceControl) {
                const valuesOfRecords = records.map(
                  (record: ControlValue) =>
                    (record.row || (record.sourcevalue ? safeParse(record.sourcevalue, 'object') : record))[
                      sourceControl.controlId as string
                    ],
                );
                const noUndefinedValues = valuesOfRecords.filter((value: ControlValue) => !_.isUndefined(value));

                if (valuesOfRecords.length) {
                  const isDate =
                    _.includes([15, 16, 46], currentItem.type) ||
                    (currentItem.type === 37 && _.includes([15, 16, 46], currentItem.enumDefault2));

                  switch (currentItem.enumDefault) {
                    case 13: // 已填
                      value = valuesOfRecords.filter((c: ControlValue) => {
                        if (sourceControl.type === 36) {
                          return c === '1';
                        } else if (_.includes([29, 34], sourceControl.type) && _.isNumber(c)) {
                          return !!c;
                        } else {
                          return !checkCellIsEmpty(c);
                        }
                      }).length;
                      break;
                    case 14: // 未填
                      value = valuesOfRecords.filter((c: ControlValue) => {
                        if (sourceControl.type === 36) {
                          return c !== '1';
                        } else if (_.includes([29, 34], sourceControl.type) && _.isNumber(c)) {
                          return !c;
                        } else {
                          return checkCellIsEmpty(c);
                        }
                      }).length;
                      break;
                    case 21: // 去重计数
                    case 22: // 单个去重计数
                      // 子表、关联多条存在计算有误的情况，不计算
                      if (sourceControl.type === 34 || (sourceControl.type === 29 && sourceControl.enumDefault === 2))
                        return;
                      value = calcSubTotalCount(valuesOfRecords, sourceControl, currentItem);
                      break;
                    case 5: // 求和
                      value = _.sum(
                        valuesOfRecords
                          .map((v: ControlValue) => v || 0)
                          .map((v: ControlValue) =>
                            _.isNumber(parseFloat(v)) && !_.isNaN(parseFloat(v)) ? parseFloat(v) : 0,
                          ),
                      );
                      value = handleDotAndRound(currentItem, value, false);
                      break;
                    case 1: // 平均
                      value =
                        _.sum(
                          noUndefinedValues.map((c: ControlValue) =>
                            _.isNumber(parseFloat(c)) && !_.isNaN(parseFloat(c)) ? parseFloat(c) : 0,
                          ),
                        ) / noUndefinedValues.length;
                      break;
                    case 2: // 最大 最晚
                      if (isDate) {
                        if (currentItem.enumDefault2 === 46) {
                          const maxDate = moment.max(
                            noUndefinedValues.filter(_.identity).map((c: ControlValue) => moment(c, 'HH:mm:ss')),
                          );
                          value = formatTimeValue(currentItem, false, maxDate);
                        } else {
                          const maxDate = _.max(
                            noUndefinedValues.filter(_.identity).map((c: ControlValue) => new Date(c || 0).getTime()),
                          );
                          const { formatMode } = getDatePickerConfigs({
                            type: currentItem.enumDefault2,
                            advancedSetting: { showtype: currentItem.unit || '' },
                          });
                          value = moment(maxDate as moment.MomentInput).format(formatMode);
                        }
                      } else {
                        value = _.max(
                          noUndefinedValues.map((c: ControlValue) =>
                            _.isNumber(parseFloat(c)) && !_.isNaN(parseFloat(c)) ? parseFloat(c) : 0,
                          ),
                        );
                      }

                      break;
                    case 3: // 最小 最早
                      if (isDate) {
                        if (currentItem.enumDefault2 === 46) {
                          const minDate = moment.min(
                            noUndefinedValues.filter(_.identity).map((c: ControlValue) => moment(c, 'HH:mm:ss')),
                          );
                          value = formatTimeValue(currentItem, false, minDate);
                        } else {
                          const minDate = _.min(
                            noUndefinedValues.filter(_.identity).map((c: ControlValue) => new Date(c || 0).getTime()),
                          );
                          const { formatMode } = getDatePickerConfigs({
                            type: currentItem.enumDefault2,
                            advancedSetting: { showtype: currentItem.unit || '' },
                          });
                          value = moment(minDate as moment.MomentInput).format(formatMode);
                        }
                      } else {
                        value = _.min(
                          noUndefinedValues.map((c: ControlValue) =>
                            _.isNumber(parseFloat(c)) && !_.isNaN(parseFloat(c)) ? parseFloat(c) : 0,
                          ),
                        );
                      }

                      break;
                  }
                }
              }
            }
          }
        }

        updateSource(controlId, value, currentSearchByChange, currentIgnoreSearch);

        // 受影响的控件集合
        const effectControls = _.filter(
          this.data,
          // 谓词必须返回 boolean：返回 boolean | number 时 lodash 会挑到
          // "按属性匹配"的那条重载，effectControls 的类型整个跑偏。filter 本就按真值过滤，包 !! 不改行为。
          item =>
            !!(
              (item.dataSource || '').indexOf(controlId) > -1 ||
              (item.type === 38 && (item.sourceControlId || '').indexOf(controlId) > -1) ||
              (item.advancedSetting &&
                item.advancedSetting?.defsource &&
                safeParse(item.advancedSetting?.defsource).filter(
                  (obj: ControlValue) =>
                    ((!obj.rcid && obj.cid === controlId) || (obj.rcid === controlId && obj.cid)) && !obj.isAsync,
                ).length) ||
              (
                (item.advancedSetting && _.get(safeParse(item.advancedSetting?.defaultfunc), 'expression')) ||
                ''
              ).indexOf(controlId) > -1 ||
              (item.type === 37 && controlId === (item.dataSource || '').slice(1, -1))
            ),
        );

        // 受影响的异步更新控件集合
        if (!this.asyncControls[controlId]) {
          const ids = _.filter(
            this.data,
            item =>
              item.advancedSetting &&
              item.advancedSetting?.defsource &&
              safeParse(item.advancedSetting?.defsource).filter(
                (obj: ControlValue) =>
                  ((!obj.rcid && obj.cid === controlId) || (obj.rcid === controlId && obj.cid)) && obj.isAsync,
              ).length,
          );

          if (ids.length) {
            this.asyncControls[controlId] = ids;
          }
        }

        // 递归更新受影响的控件
        effectControls.forEach(({ controlId }: FormControl) => {
          depthUpdateData(controlId as string, depth + 1);
        });
      };

      if (data) {
        updateControlData(controlId, data);
      }

      depthUpdateData(controlId as string, 0, value);
    } catch (err) {
      console.error('UpdateSource Error:', err);
      console.log('Error Control data:', controlId, value);
    }

    this.getAsyncData(isInit, isDefaultValue);
  }

  /**
   * 获取数据
   */
  getDataSource() {
    return this.data;
  }

  /**
   * 获取变更的控件的id集合
   */
  getUpdateControlIds() {
    return this.controlIds;
  }

  /**
   * 获取业务规则变更的控件的id集合
   */
  getUpdateRuleControlIds() {
    return this.ruleControlIds;
  }

  /**
   * 获取当前页面正更新字段用于业务规则设置字段值
   */
  getCurrentRuleControlIds() {
    return this.currentRuleControlIds;
  }

  /**
   * 业务规则更新操作完成，清除变更合集
   */
  resetCurrentRuleControlIds() {
    this.currentRuleControlIds = [];
  }

  getControlById(controlId?: string): FormControl | undefined {
    if (!controlId) return undefined;
    return find(this.data, item => item.controlId === controlId);
  }

  /**
   * 更新字段是否被文本输入格式筛选引用
   */
  checkFilterRegex(item: FormControl) {
    this.data.forEach(i => {
      if (i !== this.getControlById(i.controlId)) {
        return;
      }
      if (
        ((i.type === 2 && i.advancedSetting && i.advancedSetting.filterregex) || '').indexOf(item.controlId as string) >
        -1
      ) {
        const error = checkValueByFilterRegex(i, i.value, this.data);

        if (error) {
          _.remove(this.errorItems, e => e.controlId === i.controlId && e.errorType === FORM_ERROR_TYPE.CUSTOM);
          this.errorItems.push({
            controlId: i.controlId,
            errorType: FORM_ERROR_TYPE.CUSTOM,
            errorText: error,
            showError: true,
          });
        } else {
          this.errorItems = this.errorItems.filter(
            e => !(e.controlId === i.controlId && e.errorType === FORM_ERROR_TYPE.CUSTOM),
          );
        }
      }
    });
  }

  /**
   * 初始化查询接口引起业务规则错误
   */
  isInitSearch(controlId?: string, isInit?: boolean) {
    const effectBySearch = this.getFilterConfigs({}, 'init');
    return isInit
      ? !!_.find(effectBySearch, (ef: ControlValue) => ef.controlId === controlId) &&
          !this.loadingInfo[controlId as string]
      : !isInit;
  }

  /**
   * 设置异常控件
   */
  setErrorControl(
    controlId?: string,
    errorType?: string,
    errorMessage?: string,
    ruleItem: ControlValue = {},
    isInit?: boolean,
  ) {
    const saveIndex = _.findIndex(
      this.errorItems,
      e =>
        e.controlId === controlId &&
        e.errorType === errorType &&
        (ruleItem.ruleId ? e.ruleId === ruleItem.ruleId : true),
    );

    if (saveIndex > -1) {
      // 移除业务规则错误提示|必填错误
      if (!errorMessage) {
        this.errorItems.splice(saveIndex, 1);
      }
    } else {
      if (errorMessage && _.includes([FORM_ERROR_TYPE.RULE_REQUIRED, FORM_ERROR_TYPE.REQUIRED], errorType)) {
        this.errorItems.push({
          controlId,
          errorType,
          errorText: errorMessage,
          showError: false,
        });
      }

      if (this.isInitSearch(controlId, isInit) && errorMessage && errorType === FORM_ERROR_TYPE.RULE_ERROR) {
        this.errorItems.push({
          controlId,
          errorType,
          showError: ruleItem.hintType !== 1,
          errorMessage,
          ruleId: ruleItem.ruleId,
          ignoreErrorMessage: ruleItem.checkType === 3,
        });
      }
    }
  }

  /**
   * 获取异常控件
   */
  getErrorControls() {
    return this.errorItems;
  }

  /**
   * 设置控件loading状态
   */
  setLoadingInfo(controlIds?: string | string[], status?: boolean, autoSubmit?: boolean) {
    const newIds = _.isArray(controlIds) ? controlIds : [controlIds as string];
    newIds.map((controlId, index) => {
      if (_.find(this.data, item => controlId.includes(item.controlId as string))) {
        this.loadingInfo[controlId] = status as boolean;
      } else {
        // 子表内控件更新时，loading状态挂到父级
        const parentControl = _.find(this.data, item =>
          // 同上：谓词要返回 boolean，不然 _.find 挑错重载
          Boolean(_.find(item.relationControls || [], i => controlId.includes(i.controlId as string))),
        );

        if (parentControl) {
          this.loadingInfo[parentControl.controlId as string] = status as boolean;
        }
      }

      if (index === newIds.length - 1) {
        this.updateLoadingItems(this.loadingInfo, autoSubmit && !this.noAutoSubmit);
      }
    });
  }

  /**
   * 获取当前用户所在的部门
   */
  getCurrentDepartment(ids: string[]) {
    if (
      !ids.length ||
      !md.global.Account.accountId ||
      window.isPublicWorksheet ||
      _.isEmpty(getCurrentProject(this.projectId))
    )
      return;

    this.setLoadingInfo(ids, true);

    departmentAjax
      .getDepartmentsByAccountId({
        projectId: this.projectId,
        accountIds: [md.global.Account.accountId],
        includePath: true,
      })
      .then((result: ControlValue) => {
        this.setLoadingInfo(ids, false);

        const getDepartments = (controlId: string) => {
          const { enumDefault, advancedSetting: { allpath } = {} } =
            this.data.find(item => item.controlId === controlId) || {};
          let departments: { departmentId: string; departmentName: string }[] = [];
          result.maps.forEach((item: ControlValue) => {
            item.departments.forEach((obj: ControlValue) => {
              departments.push({
                departmentId: obj.id,
                departmentName: allpath === '1' ? obj.departmentPath : obj.name,
              });
            });
          });
          departments = _.uniqBy(departments, 'departmentId');
          return enumDefault === 0 ? JSON.stringify(departments.slice(0, 1)) : JSON.stringify(departments);
        };

        ids.forEach(controlId => {
          const value = getDepartments(controlId);

          this.updateDataSource({
            controlId,
            value,
            isInit: true,
            isDefaultValue: true,
          });

          this.onAsyncChange({
            controlId,
            value,
          });
        });
      })
      .finally(() => {
        this.setLoadingInfo(ids, false);
      });
  }

  /**
   * 获取当前用户所在的组织角色
   */
  getCurrentOrgRole(ids: string[]) {
    if (
      !ids.length ||
      !md.global.Account.accountId ||
      window.isPublicWorksheet ||
      _.isEmpty(getCurrentProject(this.projectId))
    )
      return;

    this.setLoadingInfo(ids, true);

    organizeAjax
      .getOrganizesByAccountId({ projectId: this.projectId, accountIds: [md.global.Account.accountId] })
      .then((result: ControlValue) => {
        let organizes: { organizeId: string; organizeName: string }[] = [];
        this.setLoadingInfo(ids, false);

        result.maps.forEach((item: ControlValue) => {
          item.organizes.forEach((obj: ControlValue) => {
            organizes.push({
              organizeId: obj.id,
              organizeName: obj.name,
            });
          });
        });

        organizes = _.uniqBy(organizes, 'organizeId');

        ids.forEach(controlId => {
          const { enumDefault } = this.data.find(item => item.controlId === controlId) || {};
          const value = enumDefault === 0 ? JSON.stringify(organizes.slice(0, 1)) : JSON.stringify(organizes);

          this.updateDataSource({
            controlId,
            value,
            isInit: true,
            isDefaultValue: true,
          });

          this.onAsyncChange({
            controlId,
            value,
          });
        });
      })
      .finally(() => {
        this.setLoadingInfo(ids, false);
      });
  }

  /**
   * 获取当前位置
   */
  getCurrentLocation(ids: string[]) {
    // 处理定位回来慢但是用户已经选择了位置
    ids = ids.filter(
      controlId =>
        !_.get(
          this.data.find(o => o.controlId === controlId),
          'value',
        ),
    );

    if (!ids.length) return;

    const isGoogle = Number(getMapConfig()) === 1;

    if (isGoogle) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(position => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const mapValue = JSON.stringify({
            x: lng,
            y: lat,
            address: '',
            title: '',
            coordinate: 'wgs84',
          });
          ids.forEach(controlId => {
            this.updateDataSource({
              controlId,
              value: mapValue,
              isInit: true,
              isDefaultValue: true,
            });
          });
          this.onAsyncChange({
            controlIds: ids,
            value: mapValue,
          });
        });
      }

      return;
    }

    compatibleMDJS(
      'getLocation',
      {
        success: (res: ControlValue) => {
          const { cLongitude, cLatitude, longitude, latitude, address, title } = res;
          ids.forEach(controlId => {
            let value: null | string = null;
            const control = _.find(this.data, { controlId }) || {};

            if ((typeof control.strDefault === 'string' ? control.strDefault : '00')[0] === '1') {
              value = JSON.stringify({
                x: longitude,
                y: latitude,
                coordinate: 'wgs84',
                address,
                title,
              });
            } else {
              value = JSON.stringify({
                x: cLongitude,
                y: cLatitude,
                coordinate: 'gcj02',
                address,
                title,
              });
            }

            this.updateDataSource({
              controlId,
              value,
              isInit: true,
              isDefaultValue: true,
            });
          });
          this.onAsyncChange({
            controlIds: ids,
            value: JSON.stringify({
              x: longitude,
              y: latitude,
              coordinate: 'wgs84',
              address,
              title,
            }),
          });
        },
        cancel: (res: ControlValue) => {
          const { errMsg } = res;

          if (!(errMsg.includes('cancel') || errMsg.includes('canceled'))) {
            window.nativeAlert(JSON.stringify(res));
          }
        },
      },
      () => {
        Promise.all([
          import(/* webpackChunkName: "form-map-adapters" */ 'src/ming-ui/components/amap/MapLoader'),
          import(/* webpackChunkName: "form-map-adapters" */ 'src/ming-ui/components/amap/MapHandler'),
        ]).then(async ([{ default: MapLoader }, { default: MapHandler }]) => {
          await new MapLoader().loadJs();
          const mapHandler = new MapHandler();
          mapHandler.getCurrentPos(
            (status: string, res: ControlValue) => {
              if (status === 'complete') {
                ids.forEach(controlId => {
                  this.updateDataSource({
                    controlId,
                    value: JSON.stringify({
                      x: res.position.lng,
                      y: res.position.lat,
                      address: res.formattedAddress || '',
                      title: (res.addressComponent || {}).building || '',
                    }),
                    isInit: true,
                    isDefaultValue: true,
                  });
                });
                this.onAsyncChange({
                  controlIds: ids,
                  value: JSON.stringify({
                    x: res.position.lng,
                    y: res.position.lat,
                    address: res.formattedAddress || '',
                    title: (res.addressComponent || {}).building || '',
                  }),
                });
              }

              mapHandler.destroyMap();
            },
            false,
            { locationFailedAlert: !!ids.length },
          );
        }).catch(error => console.warn('Location adapters failed:', error));
      },
    );
  }

  /**
   * 获取当前关联记录数据
   */
  getCurrentRelateData({ controlId, dataSource: worksheetId, value }: FormControl) {
    const control = _.isArray(value) ? value[0] : safeParse(value || '[]')[0];
    const { isGet, sid, sourcevalue } = control || {};
    const relateValue = safeParse(sourcevalue || '{}');
    const hasRelate = _.find(this.data, ({ advancedSetting: { defsource } = {}, dataSource, type }) => {
      return (
        // 关联记录被设为默认值的字段没找到值才拉取数据
        (safeParse(defsource || '[]').some(
          (i: ControlValue) => controlId === i.rcid && i.cid && _.isUndefined(relateValue[i.cid]),
        ) ||
          (type === 30 && String(dataSource).slice(1, -1) === controlId)) &&
        sid !== this.masterRecordRowId
      );
    });

    if (hasRelate && !isGet && sid && !sid.includes('temp')) {
      this.setLoadingInfo(controlId, true);

      // 下面按场景改 getType、挂 shareId，所以标出完整形状（getType：1 普通、3 公开表单、13 填写链接）
      const params: {
        getType: number;
        worksheetId?: string | undefined;
        rowId?: string | undefined;
        shareId?: string;
      } = {
        getType: 1,
        worksheetId,
        rowId: sid,
      };

      // 公开表单
      if (window.isPublicWorksheet) {
        params.getType = 3;
      }

      // 填写链接
      if (_.get(window, 'shareState.isPublicWorkflowRecord') && _.get(window, 'shareState.shareId')) {
        params.shareId = _.get(window, 'shareState.shareId');
        params.getType = 13;
      }

      this.requestPool
        // requestPool 创建时已经闭包捕获 abortController，这里不用（也不能）再传一次
        .getRowDetail(params)
        .then((result: ControlValue) => {
          this.setLoadingInfo(controlId, false);

          if (result.resultCode === 7 || (this.from === 2 && this.isDraft && result.resultCode === 4)) return;

          const formatValue = JSON.stringify(
            safeParse(value || '[]').map((i: ControlValue, index: number) =>
              index === 0 ? Object.assign(i, { sourcevalue: result.rowData, isGet: true }) : i,
            ),
          );

          this.updateDataSource({
            controlId,
            value: formatValue,
            ignoreSearch: true,
          });

          this.onAsyncChange({
            controlId,
            value: formatValue,
          });
        })
        .finally(() => {
          this.setLoadingInfo(controlId, false);
        });
    }
  }

  /**
   * 获取异步数据
   */
  getAsyncData(isInit?: boolean, isDefaultValue?: boolean) {
    if (_.isEmpty(this.asyncControls)) return;

    Object.keys(this.asyncControls).forEach(id => {
      (this.asyncControls[id] || []).forEach((item: FormControl) => {
        if (item.isImportFromExcel && !checkCellIsEmpty(item.value)) {
          return;
        }

        // 部门 | 组织角色
        if (item.type === 27 || item.type === 48) {
          const accounts = safeParse(
            getDynamicValue(
              this.data,
              Object.assign({}, item, {
                // asyncControls 只收 advancedSetting.defsource 为真的控件（见上面收集它的 _.filter），
                // 这里的 ?? '' 永远走不到，只为类型如实
                advancedSetting: { defsource: (item.advancedSetting?.defsource ?? '').replace(/isAsync/gi, 'async') },
              }),
              this.masterData,
            ),
          );

          if (!accounts.length) {
            this.updateDataSource({ controlId: item.controlId, value: '[]', isInit, isDefaultValue });
          } else {
            if (
              !md.global.Account.accountId ||
              window.isPublicWorksheet ||
              _.isEmpty(getCurrentProject(this.projectId))
            )
              return;

            this.setLoadingInfo(item.controlId, true);

            const INFO_OPTIONS = {
              27: {
                id: 'departmentId',
                name: 'departmentName',
                ids: 'departments',
                api: departmentAjax.getDepartmentsByAccountId,
              },
              48: {
                id: 'organizeId',
                name: 'organizeName',
                ids: 'organizes',
                api: organizeAjax.getOrganizesByAccountId,
              },
            };

            const infoObj = INFO_OPTIONS[item.type as keyof typeof INFO_OPTIONS];
            // includePath 只在部门那一支挂，所以标出完整形状
            const ajaxParams: { projectId?: string | undefined; accountIds: string[]; includePath?: boolean } = {
              projectId: this.projectId,
              accountIds: accounts.map((o: ControlValue) => o.accountId),
            };

            if (item.type === 27) {
              ajaxParams.includePath = true;
            }

            infoObj
              .api(ajaxParams)
              .then((result: ControlValue) => {
                let departments: ControlValue[] = [];
                this.setLoadingInfo(item.controlId, false);

                result.maps.forEach((r: ControlValue) => {
                  r[infoObj.ids].forEach((obj: ControlValue) => {
                    if (item.type === 27 && _.get(item, 'advancedSetting.allpath') === '1') {
                      departments.push({
                        [infoObj.id]: obj.id,
                        [infoObj.name]: obj.departmentPath,
                      });
                    } else {
                      departments.push({
                        [infoObj.id]: obj.id,
                        [infoObj.name]: obj.name,
                      });
                    }
                  });
                });

                const departmentsValue = JSON.stringify(
                  item.enumDefault === 0
                    ? _.uniqBy(departments, infoObj.id).slice(0, 1)
                    : _.uniqBy(departments, infoObj.id),
                );

                // 多部门只获取第一个
                this.updateDataSource({
                  controlId: item.controlId,
                  value: departmentsValue,
                  isInit,
                  isDefaultValue,
                });

                this.onAsyncChange({
                  controlId: item.controlId,
                  value: departmentsValue,
                });
              })
              .finally(() => {
                this.setLoadingInfo(item.controlId, false);
              });
          }
        }
      });
    });
  }

  /**
   * 能否执行查询（条件字段、字段值存在&&当前变更字段有值）
   * 查询条件支持且或，分组判断
   */
  getSearchStatus = (filters = [], controls: FormControl[] = []) => {
    const splitFilters = getArrBySpliceType(filters);
    return _.some(splitFilters, (items = []) => {
      return _.every(getItemFilters(items), item => {
        // 固定值|字段值
        const isDynamicValue = item.dynamicSource && item.dynamicSource.length > 0;
        //筛选值字段
        const fieldResult =
          _.includes(['rowid', 'currenttime'], _.get(item.dynamicSource?.[0] || {}, 'cid')) ||
          _.find(this.data, da => da.controlId === _.get(item.dynamicSource?.[0] || {}, 'cid'));
        //条件字段
        const conditionExit = _.find(
          (controls as FormControl[]).concat(SYSTEM_CONTROLS),
          (con: FormControl) => con.controlId === item.controlId,
        );
        return isDynamicValue ? fieldResult : conditionExit;
      });
    });
  };

  /**
   * 查询记录
   */
  getFilterRowsData = (
    searchControl?: FormControl,
    para?: ControlValue,
    controlId?: string,
    effectControlId?: string,
  ) => {
    const formatFilters = getFilter({ control: searchControl, formData: this.data, appId: this.appId });

    if (!formatFilters) return Promise.resolve(null);

    // 增加查询条件对比，由于一些异步更新，未完成时已被记录id,导致更新完被循环拦截(纯id拦截不准确)
    const tempFilterValue = getItemFilters(formatFilters).map((i: ControlValue) =>
      _.pick(i, ['controlId', 'value', 'values', 'maxValue', 'minValue']),
    );
    const existFilters = this.loopList.filter((i: ControlValue) => i.loopId === `${effectControlId}-${controlId}`);

    if (_.some(existFilters, e => _.isEqual(tempFilterValue, e.loopFilter))) {
      return Promise.resolve(null);
    }

    this.loopList.push({ loopId: `${effectControlId}-${controlId}`, loopFilter: tempFilterValue });

    const params = {
      filterControls: formatFilters,
      pageIndex: 1,
      searchType: 1,
      status: 1,
      getType: 7,
      ...para,
    };

    // 请求失败沿用下游无结果分支，清理字段加载状态。
    const request = this.requestPool.getFilterRowsByQueryDefault(params).catch(() => null);
    const { pendingSearchRequests } = this;

    if (!pendingSearchRequests) return request;

    // 批量添加行的遮罩需要等待实际请求完成，去重返回的空结果不计入。
    pendingSearchRequests.set(controlId, (pendingSearchRequests.get(controlId) || 0) + 1);
    return request.finally(() => {
      const pendingCount = (pendingSearchRequests.get(controlId) || 0) - 1;

      if (pendingCount) {
        pendingSearchRequests.set(controlId, pendingCount);
      } else {
        pendingSearchRequests.delete(controlId);
      }
    });
  };

  /**
   * 根据查询配置更新数据
   */
  getFilterConfigs = (control: FormControl = {}, searchType?: string) => {
    switch (searchType) {
      case 'init':
        return this.searchConfig.filter(({ items, controlId }) => {
          const curValue = _.get(
            _.find(this.data, d => d.controlId === controlId),
            'value',
          );
          const isNull = checkCellIsEmpty(curValue);

          return (
            _.every(
              getItemFilters(items),
              item =>
                _.includes(['rowid', 'currenttime'], _.get(item.dynamicSource?.[0] || {}, 'cid')) ||
                (item.dynamicSource || []).length === 0,
            ) && isNull
          );
        });
      case 'onBlur':
        return this.searchConfig
          .filter(({ controlId }) => controlId !== control.controlId)
          .filter(({ controlId, items }) => {
            const curValue = _.get(
              _.find(this.data, d => d.controlId === controlId),
              'value',
            );

            if (control.isImportFromExcel && curValue) {
              return undefined;
            }

            return _.some(
              getItemFilters(items),
              item => _.get(item.dynamicSource?.[0] || {}, 'cid') === control.controlId,
            );
          });
      default:
        return [];
    }
  };

  /**
   * 根据查询配置更新数据
   */
  updateDataBySearchConfigs = ({ control = {}, searchType }: { control?: FormControl; searchType?: string }) => {
    const filterSearchConfig = this.getFilterConfigs(control, searchType);

    if (_.isEmpty(filterSearchConfig)) return;

    filterSearchConfig.forEach(async (currentConfig: ControlValue) => {
      this.setLoadingInfo(currentConfig.controlId, true);
      const completeSearch = () => {
        if (!this.pendingSearchRequests?.get(currentConfig.controlId)) {
          this.setLoadingInfo(currentConfig.controlId, false, true);
        }
      };

      const updateData = (value: ControlValue) => {
        this.updateDataSource({
          controlId: currentConfig.controlId,
          value,
        });

        this.onAsyncChange({
          controlId: currentConfig.controlId,
          value,
        });

        // 初始时由工作表查询引起的变更遗漏
        if (searchType === 'init' && !_.includes(this.ruleControlIds, currentConfig.controlId)) {
          this.ruleControlIds.push(currentConfig.controlId);
        }

        completeSearch();
      };

      const {
        items = [],
        configs = [],
        templates = [],
        moreType,
        recordsNotFound,
        moreSort,
        sourceId,
        controlType,
        controlId,
        id,
      } = currentConfig;
      const controls: FormControl[] = _.get(templates[0] || {}, 'controls') || [];
      //当前配置查询的控件
      const currentControl = _.find(this.data, da => da.controlId === controlId);

      // 他表不执行查询
      if (!currentControl || currentControl.type === 30) {
        completeSearch();
        return;
      }

      // 表单类型转换，矫正数量配置
      let queryCount = getDefaultCount(currentControl, currentConfig.queryCount);
      // 满足查询时机
      const canSearch = this.getSearchStatus(items, controls);
      // 能配查询多条的是否赋值的控件
      const canSearchMore =
        !_.includes([29, 34], currentControl.type) || (currentControl.type === 29 && currentControl.enumDefault === 1);
      const searchControl = {
        ...currentControl,
        advancedSetting: { filters: JSON.stringify(items) },
        recordId: this.recordId,
        relationControls: controls,
      };

      //表删除、没有控件、不符合查询时机、当前配置控件已删除等不执行
      if (
        templates.length > 0 &&
        controls.length > 0 &&
        canSearch &&
        currentControl &&
        !_.includes(this.loopList, `${control.controlId}-${controlId}`)
      ) {
        //关联记录、或同源级联直接查询赋值
        if (_.includes([29], controlType) || (controlType === 35 && currentControl.dataSource === sourceId)) {
          const res = await this.debounceGetFilterRowsData(
            id,
            searchControl,
            {
              worksheetId: sourceId,
              pageSize: currentControl.enumDefault === 1 ? 1 : queryCount,
              id,
              getAllControls: true,
              sortControls: moreSort,
              ...(get(window, 'shareState.shareId') ? { relationWorksheetId: currentConfig.worksheetId } : {}),
            },
            controlId,
            control.controlId,
          );

          // 查询失败、查询多条不赋值、未查询到不赋值
          if (
            !res ||
            res.resultCode !== 1 ||
            (canSearchMore && res.count > 1 && moreType === 1) ||
            (recordsNotFound === 1 && !res.count)
          ) {
            completeSearch();
            return;
          }

          // 查询多条赋空值、未查询到赋空值
          const emptyValue = (canSearchMore && res.count > 1 && moreType === 2) || (!res.count && !recordsNotFound);

          const titleControl = _.find(_.get(currentControl, 'relationControls'), i => i.attribute === 1);
          const newValue = (res.data || []).map((item: ControlValue) => {
            const nameValue = titleControl ? item[titleControl.controlId as string] : undefined;
            return {
              isNew: true,
              isWorksheetQueryFill: _.get(currentControl.advancedSetting || {}, 'showtype') === '1',
              sourcevalue: JSON.stringify(item),
              row: item,
              type: 8,
              sid: item.rowid,
              name: getCurrentValue(titleControl, nameValue, { type: 2 }),
            };
          });

          if ((_.isEmpty(newValue) || emptyValue) && _.includes([29], controlType)) {
            this.isMobile ? updateData('') : updateData('deleteRowIds: all');
          } else {
            emptyValue ? updateData('') : updateData(JSON.stringify(newValue));
          }
        } else {
          //子表和普通字段需判断映射字段存在与否
          const canMapConfigs = configs.filter(({ cid, subCid }: { cid?: string; subCid?: string }) => {
            return (_.find(controls, c => c.controlId === subCid) || subCid === 'rowid') && currentControl.type === 34
              ? _.find(currentControl.relationControls || [], re => re.controlId === cid)
              : currentControl.controlId === cid;
          });

          if (!canMapConfigs.length) {
            completeSearch();
            return;
          }

          const res = await this.debounceGetFilterRowsData(
            id,
            searchControl,
            {
              worksheetId: sourceId,
              pageSize: controlType === 34 ? queryCount : 1,
              id,
              getAllControls: controlType === 34,
              sortControls: moreSort,
              ...(get(window, 'shareState.shareId') ? { relationWorksheetId: currentConfig.worksheetId } : {}),
            },
            controlId,
            control.controlId,
          );

          // 失败、查询多条不赋值
          if (
            !res ||
            res.resultCode !== 1 ||
            (canSearchMore && res.count > 1 && moreType === 1) ||
            (recordsNotFound === 1 && !res.count)
          ) {
            completeSearch();
            return;
          }

          // 查询多条赋空值、未查询到赋空值
          const emptyValue = (canSearchMore && res.count > 1 && moreType === 2) || (!res.count && !recordsNotFound);

          if (emptyValue) {
            updateData(
              controlType === 34
                ? {
                    action: 'clearAndSet',
                    isDefault: true,
                    rows: [],
                  }
                : '',
            );
            return;
          }

          const filterData = res.data || [];

          //子表
          if (controlType === 34) {
            const newValue: ControlValue[] = [];

            if (filterData.length) {
              filterData.forEach((item: ControlValue) => {
                const row: Record<string, ControlValue> = {};
                canMapConfigs.map(({ cid = '', subCid = '' }) => {
                  const controlVal = _.find(currentControl.relationControls || [], re => re.controlId === cid);

                  if (controlVal) {
                    if (subCid === 'rowid') {
                      row[cid] =
                        controlVal.type === 29
                          ? JSON.stringify([
                              {
                                sourcevalue: JSON.stringify(item),
                                row: item,
                                type: 8,
                                sid: item.rowid,
                              },
                            ])
                          : item.rowid;
                      return;
                    }

                    row[cid] = formatSearchResultValue({
                      targetControl: _.find(controls, s => s.controlId === subCid),
                      currentControl: controlVal,
                      controls,
                      searchResult: item[subCid] || '',
                    });
                  }
                });
                //映射明细所有字段值不为空
                if (_.some(Object.values(row), i => !_.isUndefined(i))) {
                  newValue.push({
                    ...row,
                    rowid: `temprowid-${uuidv4()}`,
                    allowedit: true,
                    addTime: new Date().getTime(),
                  });
                }
              });
            }

            updateData({
              action: 'clearAndSet',
              isDefault: true,
              rows: newValue,
            });
          } else {
            //普通字段取第一条
            const currentId = _.get(canMapConfigs[0] || {}, 'subCid');
            //取该控件值去填充
            const item = _.find(controls, c => c.controlId === currentId);
            const value = formatSearchResultValue({
              targetControl: item,
              currentControl,
              controls,
              searchResult: (filterData[0] || {})[currentId],
            });

            // 防止新建的时候无效变更引起的报错提示
            if (searchType === 'init' && _.isEqual(value, currentControl.value)) {
              completeSearch();
              return;
            }

            updateData(value);
          }
        }
      } else {
        completeSearch();
      }
    });
  };

  revalidateControl(controlId?: string) {
    // 这里的 controlId 都来自 this.data 自身，取不到的话下面读 item.controlId 本来就会抛
    const item = _.find(this.data, c => c.controlId === controlId) as FormControl;
    const data = this.data;
    const masterData = this.masterData;
    const ignoreRequired = true;
    const verifyAllControls = true;
    const { errorType, errorText } = onValidator({
      item,
      data,
      masterData,
      ignoreRequired,
      verifyAllControls,
      appId: _.get(masterData, 'appId') || this.appId,
    });

    if (errorType) {
      this.errorItems.push({
        controlId: item.controlId,
        errorType,
        errorText,
        showError: false,
      });
    } else {
      _.remove(this.errorItems, obj => obj.controlId === item.controlId);
    }
  }

  /**
   * 操作字段的 store
   */
  // fn 既可以是方法名字符串，也可以是 { fnName, controlId } —— 后者只作用于指定控件的 store
  callStore(...call: SubListStoreCall): void {
    const target = call[0];
    const fnName = typeof target === 'string' ? target : target.fnName;
    Object.values(this.storeCenter).forEach(store => {
      if (
        typeof target !== 'string' &&
        target.controlId &&
        target.controlId !== store.getState().base.control?.controlId
      )
        return;
      switch (fnName) {
        case 'reset':
          store.reset();
          break;
        case 'cancelChange':
          store.cancelChange();
          break;
        case 'clearSubListErrors':
          if (isChildTableStore(store)) store.clearSubListErrors();
          break;
        case 'setUniqueError':
          if (isChildTableStore(store)) {
            const options = call[1];
            if (
              options &&
              'badData' in options &&
              Array.isArray(options.badData) &&
              options.badData.every((id: unknown) => typeof id === 'string')
            )
              store.setUniqueError({ badData: options.badData });
            else store.setUniqueError();
          }
          break;
        case 'setEmpty':
          if (isChildTableStore(store)) store.setEmpty();
          else {
            const options = call[1];
            if (
              options &&
              'ignoreControlId' in options &&
              Array.isArray(options.ignoreControlId) &&
              options.ignoreControlId.every((id: unknown) => typeof id === 'string')
            )
              store.setEmpty({ ignoreControlId: options.ignoreControlId });
            else store.setEmpty();
          }
          break;
        case 'dispatch':
          if (call.length === 2 && call[1] && 'type' in call[1]) {
            const action = call[1];
            if (isChildTableStore(store) && isChildTableAction(action)) store.dispatch(action);
            else if (isRelateRecordTableStore(store) && isRelateRecordAction(action)) store.dispatch(action);
          }
          break;
      }
    });
  }
}
