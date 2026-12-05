import React, { Fragment } from 'react';
import { flushSync } from 'react-dom';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _, {
  debounce,
  filter,
  find,
  findIndex,
  get,
  includes,
  isArray,
  isEmpty,
  isFunction,
  isUndefined,
  last,
  omit,
  pick,
} from 'lodash';
import moment from 'moment';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Button, Icon, Menu, MenuItem, Skeleton } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import worksheetAjax from 'src/api/worksheet';
import { createRequestPool } from 'worksheet/api/standard';
import { mobileSelectRecord } from 'mobile/components/RecordCardListDialog';
import { batchEditRecord } from 'worksheet/common/BatchEditRecord';
import RecordInfoContext from 'worksheet/common/recordInfo/RecordInfoContext';
import { getSheetViewRows, getTreeExpandCellWidth } from 'worksheet/common/TreeTableHelper';
import WorkSheetFilter from 'worksheet/common/WorkSheetFilter';
import Pagination from 'worksheet/components/Pagination';
import { SearchInput } from 'worksheet/components/RelateRecordTable/Operate';
import MobileSearchInput from 'worksheet/components/SearchInput';
import { CONTROL_EDITABLE_WHITELIST } from 'worksheet/constants/enum';
import { CHILD_TABLE_ALLOW_IMPORT_CONTROL_TYPES, ROW_HEIGHT } from 'worksheet/constants/enum';
import { SHEET_VIEW_HIDDEN_TYPES, SYSTEM_CONTROLS, WORKSHEETTABLE_FROM_MODULE } from 'worksheet/constants/enum';
import { TableDimensionAdapterContext, type TableDimensionAdapter } from 'src/common/theme/tableDensityContext';
import { FORM_ERROR_TYPE_TEXT, FROM, WIDGET_VALUE_ID } from 'src/components/Form/core/config';
import DataFormat from 'src/components/Form/core/DataFormat';
import { selectRecords } from 'src/components/SelectRecords';
import { WIDGETS_TO_API_TYPE_ENUM } from 'src/pages/widgetConfig/config/widget';
import { SYS } from 'src/pages/widgetConfig/config/widget.js';
import { canAsUniqueWidget } from 'src/pages/widgetConfig/util/setting';
import { ADD_EVENT_ENUM } from 'src/pages/widgetConfig/widgetSetting/components/CustomEvent/config.js';
import { browserIsMobile } from 'src/utils/common';
import { checkCellIsEmpty, controlState, getTitleTextFromControls } from 'src/utils/control';
import { controlBatchCanEdit } from 'src/utils/control';
import { isRelateRecordTableControl, parseAdvancedSetting, replaceByIndex } from 'src/utils/control';
import { sortControlByIds, updateOptionsOfControls } from 'src/utils/control';
import type { ControlValue, FormControl, RecordRow } from 'src/utils/controlTypes';
import { addBehaviorLog } from 'src/utils/project';
import {
  copySublistRow,
  filterEmptyChildTableRows,
  filterRowsByKeywords,
  formatRecordToRelateRecord,
  handleSortRows,
  handleUpdateDefsourceOfControl,
} from 'src/utils/record';
import { updateRelateRecordSorts } from 'src/pages/worksheet/controllers/record';
import { getSheetStylesOfRelateRecordTable } from 'src/utils/worksheet';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import ColumnHead from '../BaseColumnHead';
import RowHeadColumn from '../BaseColumnHead/RowHeadColumn';
import { openChildTable } from '../ChildTableDialog';
import ExportSheetButton from '../ExportSheetButton';
import { importFileToChildTable } from '../ImportFileToChildTable';
import WorksheetTable from '../WorksheetTable';
import ChildTableContext from './ChildTableContext';
import RowHead, {
  hideFloatDragNow,
  hideFloatInsertNow,
  scheduleHideRowFloats,
  showRowFloats,
} from './ChildTableRowHead';
import ChildTableSummaryCell from './ChildTableSummaryCell';
import MobileTable from './MobileTable';
import * as actions from './redux/actions';
import type { ChildTableDispatch, ChildTableState } from 'src/utils/subListStoreTypes';
import RowDragManager, {
  canEnableChildTableDragAndInsert,
  getViewModeSortQueue,
  type ViewModeSortQueue,
} from './rowDrag';
import RowDetailMobile from './RowDetailMobileModal';
import RowDetail from './RowDetailModal';

const IconBtn = styled.span`
  color: var(--color-text-tertiary);
  display: inline-block;
  height: 28px;
  font-size: var(--font-2xl);
  line-height: 28px;
  padding: 0 var(--space-1);
  border-radius: var(--radius-sm);
  &:hover {
    background: var(--color-background-hover);
  }
`;

const SearchResultNum = styled.div`
  font-size: var(--font-sm);
  color: var(--color-text-tertiary);
  margin-right: var(--space-4);
`;

const AddRowComp = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  height: 36px;
  cursor: pointer;
  padding-left: 14px;
  font-size: var(--font-xs);
  .hoverShow {
    visibility: hidden;
  }
  &:hover {
    background: var(--color-background-secondary);
    .hoverShow {
      visibility: visible;
    }
  }
`;

const BatchAddOfAddRowComp = styled.div`
  margin-left: var(--space-8);
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-sm);
  padding: 0 var(--space-2);
  background: var(--color-background-primary);
  &:hover {
    color: var(--color-primary-text);
  }
`;

const DropIcon = styled.span`
  position: relative;
  display: inline-block;
  width: 28px;
  text-align: center;
  cursor: pointer;
  color: var(--color-text-title);
  height: 34px;
  line-height: 34px;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  &:hover {
    background-color: var(--color-background-hover);
  }
  &:before {
    position: absolute;
    content: '';
    width: 1px;
    height: 16px;
    top: 9px;
    left: -0.5px;
    background-color: var(--color-border-primary);
  }
`;

const isMobile = browserIsMobile();
const systemControls = SYSTEM_CONTROLS.map((c: FormControl) => ({ ...c, fieldPermission: '111' }));
const MAX_COUNT = 1000;
const LOADING_MASK_DISMISS_DELAY = 60 * 1000;

/**
 * 批量编辑弹层（BatchEditRecord）交过来的待更新项 —— 【不是】 FormControl。
 * 它的 editType 装的是弹层自己的 tab 类型（'modify' / 'clear'，见
 * BatchEditRecord/controller.ts:93），而 FormControl.editType 是服务端的数字增量标记。
 * 两者同名不同义，所以这里必须单独建型，不能复用 FormControl。
 */
interface BatchUpdateControl {
  controlId: string;
  /** 控件类型，29 = 关联记录 */
  type?: number;
  /** 'clear' 表示这一项是「清空」而不是「修改」 */
  editType?: string;
  value?: any;
  sourceValue?: any;
}

const maxAllowFrozenColumnIndex = 10;

const getDefaultSummaryTypes = (control?: FormControl) => {
  const types = safeParse(control?.advancedSetting?.statisticsseting || '[]', 'array');
  return types.reduce((acc: Record<string, number>, curr: { id: string; type: number }) => {
    acc[curr.id] = curr.type;
    return acc;
  }, {});
};

/**
 * `refresh` / `loadRows` 的第二个参数。
 *
 * 两个键都显式带 `| undefined`：这两个值**不做任何变换**，只是被当布尔用（`if (needResetControls)`、
 * `if (isWorkflow && isRefresh)`、`getWorksheet: needResetControls`）。所以「显式传 undefined」与「不写该键」
 * 在运行期**完全等价**（都绑到 undefined），EOPT 下若拒绝前者就是把一个真实 ABI 输入判成错误。
 * 纯类型放宽，不改任何默认值 / guard / body。
 */
interface RefreshOptions {
  needResetControls?: boolean | undefined;
  isRefresh?: boolean | undefined;
}

class ChildTable extends React.Component<any, any> {
  // 下面这些都是构造函数 / render / ref 回调里用 this.x = ... 赋的实例字段。
  // TS 不把构造函数赋值当字段声明，不写这几行每次读取都报 TS2339。
  // declare 是纯类型声明，babel 的 TS preset 整行擦除，运行时零影响 ——
  // 不要改成带初值的类字段，那会真的生成赋值语句，覆盖掉 ref 回调写进来的值。
  /** props.controls 的快照，用来和下一次 props 比对 */
  declare controls: FormControl[];
  // 老环境（无 AbortController）下是 undefined。
  // 原来写的是 `... && new AbortController()`，取到的是 false —— 而下游
  // createRequestPool / DataFormat 的入参都是 AbortController | undefined，
  // false 只是碰巧同为假值。改成三元，让类型和语义一致。
  declare abortController: AbortController | undefined;
  declare requestPool: ReturnType<typeof createRequestPool>;
  /** rowid -> 该行的 DataFormat 实例，避免每次渲染重建 */
  declare dataFormatCacheMap: Map<string, any>;
  /** rowid -> 该行是否有字段在异步加载 */
  declare rowsLoading: Record<string, boolean>;
  /** 任意一行在加载时盖的遮罩 */
  declare showLoadingMask: boolean;
  declare isUnmounted: boolean;
  declare loadingMaskDismissTimer: ReturnType<typeof setTimeout> | undefined;
  declare cellErrorTip: HTMLDivElement | null;
  declare pendingRowWrites: number;
  declare loadingMaskDismissed: boolean;
  /** 上一次重建过树形结构的 rows，用来判断要不要再建 */
  declare _treeRebuiltForRows: RecordRow[];
  /** 子表容器 DOM，由 ref 回调写入 */
  declare childTableCon: HTMLElement;
  /** 控件配置的 direction：'1' 为纵向 */
  declare defaultDirection: 'vertical' | 'horizontal';
  /** 新增按钮是否禁用（无列 / 只读 / 不允许新增） */
  declare disabledNew: boolean;
  /** 行数是否已达上限 */
  declare isExceed: boolean;
  /** 展开态单元格额外占用的宽度 */
  declare expandCellAppendWidth: number;
  declare rowDragManager: RowDragManager;
  declare activeViewModeSortQueue: ViewModeSortQueue<RecordRow> | undefined;
  declare canDragRow: boolean;
  declare canInsertRow: boolean;
  declare prevCanDragRow: boolean;
  declare prevCanInsertRow: boolean;

  static override contextType = RecordInfoContext;
  static override propTypes = {
    mode: PropTypes.string,
    entityName: PropTypes.string,
    recordId: PropTypes.string,
    control: PropTypes.shape({}),
    masterData: PropTypes.shape({}),
    registerCell: PropTypes.func,
    loadRows: PropTypes.func,
    initRows: PropTypes.func,
    addRow: PropTypes.func,
    updateRow: PropTypes.func,
    deleteRow: PropTypes.func,
    sortRows: PropTypes.func,
    resetRows: PropTypes.func,
    mobileIsEdit: PropTypes.bool,
    showSearch: PropTypes.bool,
    showExport: PropTypes.bool,
  };

  static defaultProps = {
    masterData: { formData: [] },
    registerCell: () => {},
  };

  static getDerivedStateFromProps(props, state) {
    const nextValue = _.get(props, 'control.value');

    if (!state.__valueChangedInited) {
      return { __valueChangedInited: true, __lastObservedValue: nextValue, valueChanged: false };
    }

    if (!_.isEqual(state.__lastObservedValue, nextValue)) {
      return { __lastObservedValue: nextValue, valueChanged: true };
    }

    // 主记录保存后子表 control.value 切回已保存态，需让筛选/刷新等依赖项重新可用；
    // 真正的"已脏未保存"状态由 changes.isDirty / recordEditing 持续兜底。
    if (state.valueChanged) {
      return { valueChanged: false };
    }

    return null;
  }

  constructor(props) {
    super(props);
    this.defaultDirection = get(props, 'control.advancedSetting.direction') === '1' ? 'vertical' : 'horizontal';
    this.state = {
      controls: this.getControls(props),
      tempSheetColumnWidths: {},
      previewRowIndex: null,
      recordVisible: false,
      loading: !!props.recordId && !props.initSource && !(get(props, 'base.loaded') || get(props, 'base.reset')),
      selectedRowIds: [],
      pageIndex: 1,
      keywords: '',
      pageSize: this.settings.rownum,
      headHeight: 34,
      frozenIndex: this.settings.frozenIndex,
      frozenIndexChanged: false,
      disableMaskDataControls: {},
      rowsLoadingStatus: {},
      showLoadingMask: false,
      canDismissLoadingMask: false,
      loadingMaskText: '',
      menuVisible: false,
      layoutDirection: this.defaultDirection,
    };
    this.state.sheetColumnWidths = this.getSheetColumnWidths();
    this.controls = props.controls;
    this.abortController = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
    this.requestPool = createRequestPool({ abortController: this.abortController });
    const _handleUpdateCell = this.handleUpdateCell.bind(this);

    this.handleUpdateCell = (...args) => {
      flushSync(() => {
        _handleUpdateCell(...args);
      });
    };

    this.dataFormatCacheMap = new Map();
    props.registerCell(this);
    this.rowsLoading = {};
    this.pendingRowWrites = 0;
    this.loadingMaskDismissed = false;
    this.showLoadingMask = false;
    this.rowDragManager = new RowDragManager();
  }

  override componentDidMount() {
    this.isUnmounted = false;
    const { control, recordId, needResetControls } = this.props;
    this.updateDefsourceOfControl();

    if (recordId) {
      if (!(get(this, 'props.base.loaded') || get(this, 'props.base.reset'))) {
        this.loadRows(undefined, { needResetControls });
      } else {
        // store 已加载完成(如大表单复用/切换记录预置的 store)，loadRows 不会再触发，
        // 此时若树形 treeMap 未建则主动补建，避免展开 icon 不显示
        this.ensureTreeTableViewData();
      }
    }

    if (_.isFunction(control.addRefreshEvents)) {
      control.addRefreshEvents(control.controlId, (options?: RefreshOptions) => this.refresh(null, options));
    }

    if (browserIsMobile()) return;
    $(this.childTableCon).on('mouseenter', '.cell:not(.row-head)', this.handleMouseEnter);
    $(this.childTableCon).on('mouseleave', '.cell:not(.row-head)', this.handleCellMouseLeave);
    window.addEventListener('keydown', this.handleKeyDown);
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.refreshFlag && this.props.refreshFlag !== prevProps.refreshFlag) {
        this.refresh();
      }

      const { initRows } = this.props;
      this.updateDefsourceOfControl(this.props);
      const control = prevProps.control;
      const nextControl = this.props.control;
      const isAddRecord = !this.props.recordId;
      const valueChanged = !_.isEqual(control.value, nextControl.value);

      if (this.props.recordId !== prevProps.recordId) {
        this.refresh(this.props, {
          needResetControls: false,
        });
      } else if (isAddRecord && valueChanged && typeof nextControl.value === 'undefined') {
        initRows([]);
      }

      if (
        nextControl.controlId !== control.controlId ||
        !_.isEqual(nextControl.showControls, control.showControls) ||
        !_.isEqual(
          (control.relationControls || []).map((a: FormControl) => a.fieldPermission),
          (nextControl.relationControls || []).map((a: FormControl) => a.fieldPermission),
        ) ||
        !_.isEqual(
          (control.relationControls || []).map((a: FormControl) => a.required),
          (nextControl.relationControls || []).map((a: FormControl) => a.required),
        )
      ) {
        this.setState(
          {
            controls: this.getControls(this.props),
          },
          () => {
            if (!_.isEqual(nextControl.showControls, control.showControls)) {
              this.setState({
                sheetColumnWidths: this.getSheetColumnWidths(this.props.control),
              });
            }
          },
        );
      } // 重新渲染子表来适应新宽度

      // 重新渲染子表来适应新宽度
      if (
        this.props.control.sideVisible !== prevProps.control.sideVisible ||
        this.props.control.formWidth !== prevProps.control.formWidth
      ) {
        setTimeout(() => {
          try {
            if (this.worksheettable && this.worksheettable.current) {
              const ref = this.worksheettable.current;

              if (typeof ref.updateSize === 'function') {
                ref.updateSize();
              } else if (typeof ref.handleUpdate === 'function') {
                ref.handleUpdate();
              }
            }
          } catch (err) {
            console.error(err);
          }
        }, 100);
      }

      if (!_.isEqual(prevProps.rows, this.props.rows)) {
        const { pageIndex, pageSize } = this.state;
        const pageNum = Math.ceil(this.props.rows.length / pageSize);

        if (pageIndex > pageNum && pageNum) {
          this.setState({
            pageIndex: pageNum,
          });
        }

        if (get(this.props, 'lastAction.type') === 'CLEAR_AND_SET_ROWS') {
          const previousRowIds = new Set(prevProps.rows.map((row: RecordRow) => row.rowid));
          const currentRowIds = new Set(this.props.rows.map((row: RecordRow) => row.rowid));
          // 导入替换的新行已创建计算实例，保留其导入值保护标记和异步回填链路。
          // 旧行及已移除行的缓存仍需失效，避免外部赋值后复用过期数据。
          this.dataFormatCacheMap.forEach((_dataFormat, rowId) => {
            if (previousRowIds.has(rowId) || !currentRowIds.has(rowId)) {
              this.dataFormatCacheMap.delete(rowId);
            }
          });
        }
      }

      this.ensureTreeTableViewData();
    }

    if (this.prevCanInsertRow && !this.canInsertRow) {
      hideFloatInsertNow();
    }
    if (this.prevCanDragRow && !this.canDragRow) {
      hideFloatDragNow();
    }
    this.prevCanInsertRow = this.canInsertRow;
    this.prevCanDragRow = this.canDragRow;
  }

  // 树形子表自愈：行已就位但 treeMap 未覆盖根行时主动补建一次。
  // 切换记录时大表单会替换子表 store，新 store 的建树逻辑(setRowsFromStaticRows)可能排在
  // waitListForLoadRows 队列里，而该队列仅在 LOAD_ROWS_COMPLETE 时 drain；若新 store 未走
  // loadRows 便不会触发，导致树永不建、展开 icon 消失。此处兜底覆盖所有行注入路径。
  ensureTreeTableViewData() {
    const { base = {}, rows = [], treeTableViewData = {}, updateTreeTableViewData } = this.props;

    if (!get(base, 'isTreeTableView') || !isFunction(updateTreeTableViewData)) {
      return;
    }

    const realRows: RecordRow[] = rows.filter((r: RecordRow) => r.rowid && !/^empty-/.test(r.rowid));

    if (!realRows.length) {
      return;
    }

    const treeMap = treeTableViewData.treeMap || {};
    const rootRows: RecordRow[] = realRows.filter((r: RecordRow) => !r.pid);
    const missing = rootRows.some((r: RecordRow) => !treeMap[r.rowid]);

    if (!missing) {
      return;
    }

    // 用 rows 引用去重：同一份 rows(引用未变)重建仍补不出根行(degenerate)时不再重试，避免死循环；
    // 切换/切回记录会替换 store 产生新 rows 引用，不会被误跳过，确保能重新建树
    if (this._treeRebuiltForRows === rows) {
      return;
    }

    this._treeRebuiltForRows = rows;
    updateTreeTableViewData();
  }

  override shouldComponentUpdate(nextProps, nextState) {
    if (!_.isEqual(this.state, nextState)) {
      return true;
    }

    return (
      !_.isEqual(get(this.props, 'treeTableViewData.treeMap'), get(nextProps, 'treeTableViewData.treeMap')) ||
      !_.isEqual(this.props.rows, nextProps.rows) ||
      !_.isEqual(this.props.cellErrors, nextProps.cellErrors) ||
      !_.isEqual(this.props.mobileIsEdit, nextProps.mobileIsEdit) ||
      !_.isEqual(this.props.control.relationControls, nextProps.control.relationControls) ||
      !_.isEqual(this.props.control.fieldPermission, nextProps.control.fieldPermission) ||
      !_.isEqual(this.props.sortConfig, nextProps.sortConfig) ||
      !_.isEqual(this.props.filterControls, nextProps.filterControls) ||
      !_.isEqual(this.props.changes, nextProps.changes) ||
      !_.isEqual(this.props.valueChanged, nextProps.valueChanged)
    );
  }

  override componentWillUnmount() {
    const { mode, control } = this.props;
    this.isUnmounted = true;
    clearTimeout(this.loadingMaskDismissTimer);
    this.pendingRowWrites = 0;

    if (mode !== 'dialog' && _.isFunction(control.addRefreshEvents)) {
      control.addRefreshEvents(control.controlId, undefined);
    }

    $(this.childTableCon).off('mouseenter', '.cell:not(.row-head)', this.handleMouseEnter);
    $(this.childTableCon).off('mouseleave', '.cell:not(.row-head)', this.handleCellMouseLeave);
    this.handleMouseLeave();
    this.rowDragManager && this.rowDragManager.destroy();
    // 卸载时仅解绑当前组件实例的 UI 回滚回调，不清空待提交排序队列，确保关闭弹窗时后续排序仍能落库。
    this.activeViewModeSortQueue && this.activeViewModeSortQueue.detachUi(this);
    hideFloatInsertNow();
    hideFloatDragNow();
    window.removeEventListener('keydown', this.handleKeyDown);
    this.abortController && this.abortController.abort && this.abortController.abort();
    this.dataFormatCacheMap.clear();
    window.handFocusCell = false;
  }

  worksheettable = React.createRef();
  searchRef = React.createRef<React.ElementRef<typeof MobileSearchInput>>();

  get settings() {
    const { control = {} } = this.props;
    const parsedSettings = parseAdvancedSetting(control.advancedSetting);
    let { min, max, rownum, enablelimit, treeLayerControlId } = parsedSettings;
    let minCount;
    let maxCount = _.get(window, 'shareState.isPublicForm') ? 200 : MAX_COUNT;

    if (enablelimit) {
      minCount = min;
      maxCount = max;
    }

    return { ...parsedSettings, minCount, maxCount, rownum, treeLayerControlId };
  }

  get useUserPermission() {
    const { control } = this.props;
    const [isHiddenOtherViewRecord] = (control.strDefault || '000').split('');
    return !!+isHiddenOtherViewRecord;
  }

  get searchConfig() {
    const { searchConfig, base } = this.props;
    return get(base, 'searchConfig') || searchConfig;
  }

  get worksheetInfo() {
    const { base = {} } = this.props;
    return base.worksheetInfo || {};
  }

  get showAsPages() {
    const { base = {} } = this.props;
    return get(this, 'props.control.advancedSetting.showtype') === '2' && !isMobile && !base.isTreeTableView;
  }

  getControls(props, { newControls }: { newControls?: FormControl[] } = {}) {
    props = props || this.props;
    const { baseLoading, from, appId, base = {}, control = {}, updateBase } = props;
    const { useUserPermission } = this;
    const { instanceId, workId, worksheetInfo } = base;
    const isWorkflow =
      ((instanceId && workId) || window.shareState.isPublicWorkflowRecord) &&
      worksheetInfo.workflowChildTableSwitch !== false;
    const {
      showControls = [],
      advancedSetting = {},
      relationControls = [],
    }: { relationControls: FormControl[]; [key: string]: any } = control;

    if (baseLoading) {
      return [];
    }

    const controls = replaceControlsTranslateInfo(
      appId,
      worksheetInfo.worksheetId,
      (newControls || get(base, 'controls') || props.controls).map((c: FormControl) => ({
        ...c,
        ...(isWorkflow
          ? {
              // 刷新行接口返回的是工作表权限，审批节点权限以初始化时的工作项字段为准。
              controlPermissions: get(
                _.find(base.originControls, { controlId: c.controlId }),
                'controlPermissions',
                c.controlPermissions,
              ),
            }
          : {
              controlPermissions:
                isRelateRecordTableControl(c) || c.type === 34
                  ? '000'
                  : useUserPermission
                    ? c.controlPermissions
                    : controlState(control, from).editable
                      ? '111'
                      : '101',
            }),
        // ...(isWorkflow && control.type === WIDGETS_TO_API_TYPE_ENUM.SECTION ? {} : {}),
      })),
    );
    let controlssorts = [];

    try {
      controlssorts = JSON.parse(advancedSetting.controlssorts);
    } catch (err) {
      console.log(err);
    }

    // controlssorts 可能是子表新增字段之前存下的旧排序，缺失的字段按显示字段顺序补齐，
    // 避免落到接口返回的无序 controls 上导致列顺序错乱
    const sortedControlIds = _.isEmpty(controlssorts) ? showControls : _.uniq(controlssorts.concat(showControls));

    let result = sortControlByIds(controls, sortedControlIds).map((c: FormControl) => {
      const control = { ...c };
      const resetedControl = _.find(relationControls.concat(systemControls), { controlId: control.controlId });

      if (resetedControl) {
        control.required = resetedControl.required;
        control.fieldPermission = resetedControl.fieldPermission;
      }

      if (!_.find(showControls, scid => control.controlId === scid)) {
        if (control.type === 52) {
          control.hidden = true;
          if (isWorkflow) {
            control.fieldPermission = (control.fieldPermission || '000').replace(/^(\d)\d(\d)$/, '$11$2');
          }
        } else {
          control.fieldPermission = (control.fieldPermission || '000').replace(/^\d(\d)\d$/, '0$10');
        }
      } else {
        control.fieldPermission = replaceByIndex(control.fieldPermission || '111', 2, '1');
      }

      if (!useUserPermission && !isWorkflow) {
        control.controlPermissions = '111';
      } else {
        if (isWorkflow) {
          control.controlPermissions = replaceByIndex(control.controlPermissions || '111', 2, '1');
        }
      }

      if (
        control.controlId === 'ownerid' ||
        (_.get(window, 'shareState.isPublicWorkflowRecord') &&
          _.includes(
            [
              WIDGETS_TO_API_TYPE_ENUM.USER_PICKER,
              WIDGETS_TO_API_TYPE_ENUM.DEPARTMENT,
              WIDGETS_TO_API_TYPE_ENUM.ORG_ROLE,
            ],
            control.type,
          ))
      ) {
        control.controlPermissions = replaceByIndex(control.controlPermissions || '111', 1, '0');
        control.fieldPermission = replaceByIndex(control.fieldPermission || '111', 1, '0');
      }

      return control;
    });
    updateBase({ controls: result });
    result = result.filter(
      c =>
        c &&
        !(
          window.isPublicWorksheet &&
          _.includes([WIDGETS_TO_API_TYPE_ENUM.USER_PICKER, WIDGETS_TO_API_TYPE_ENUM.DEPARTMENT], c.type)
        ),
    );
    return result;
  }

  updateAbortController = () => {
    this.abortController && this.abortController.abort && this.abortController.abort();
    this.abortController = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
    this.requestPool = createRequestPool({ abortController: this.abortController });
    this.dataFormatCacheMap.clear();
  };

  getControl(controlId: string) {
    return _.find(this.state.controls, { controlId });
  }

  handleKeyDown = (e: KeyboardEvent) => {
    if (
      (window.isMacOs ? e.metaKey : e.ctrlKey) &&
      e.key === 'Enter' &&
      this.childTableCon &&
      this.childTableCon.querySelector('.cell.focus')
    ) {
      e.preventDefault();
      e.stopPropagation();
      this.handleAddRowByLine();
    }
  };

  handleClearAndSetRows(rows: RecordRow[]) {
    const { control, clearAndSetRows } = this.props;
    const { controls = [] } = this.state;
    const sort = safeParse(control.advancedSetting.sorts)[0];

    if (sort && sort.controlId) {
      const sortControl = _.find(controls, (c: FormControl) => c.controlId === sort.controlId);

      if (sortControl) {
        clearAndSetRows(handleSortRows(rows, sortControl, sort.isAsc));
        return;
      }
    }

    clearAndSetRows(rows);
  }

  updateDefsourceOfControl(nextProps?) {
    const { recordId, masterData } = nextProps || this.props;
    const relateRecordControl = (nextProps || this.props).control;
    this.setState(oldState => {
      return {
        controls: handleUpdateDefsourceOfControl({
          recordId,
          relateRecordControl,
          masterData,
          controls: oldState.controls,
        }),
      };
    });
  }

  loadRows(nextProps?, { needResetControls, isRefresh }: RefreshOptions = {}) {
    const { control, recordId, masterData, loadRows, from, base = {} } = nextProps || this.props;
    const {
      isTreeTableView,
      instanceId,
      workId,
      worksheetInfo,
      originControls,
    }: { originControls: FormControl[]; [key: string]: any } = base;
    const isWorkflow =
      ((instanceId && workId) || window?.shareState?.isPublicWorkflowRecord) &&
      worksheetInfo?.workflowChildTableSwitch !== false;

    if (!recordId || !masterData) {
      return;
    }

    loadRows({
      getWorksheet: needResetControls,
      worksheetId: masterData.worksheetId,
      recordId,
      controlId: control.controlId,
      isCustomButtonFillRecord: control.isCustomButtonFillRecord,
      from,
      isTreeTableView,
      setLoadingInfo: control.setLoadingInfo,
      callback: res => {
        if (isFunction(get(control, 'dataFormat.current.revalidateControl'))) {
          control.dataFormat.current.revalidateControl(control.controlId);
        }

        if (res === null) {
          this.setState({
            error: _l('没有权限'),
          });
          return;
        }

        const state = { loading: false };

        if (needResetControls) {
          let newControls: FormControl[] = (
            _.get(res, 'worksheet.template.controls') || _.get(res, 'template.controls')
          ).concat(systemControls);
          // 这里要和 getControls 一起统一到 action 内处理
          const { uniqueControlIds } = parseAdvancedSetting(control.advancedSetting);
          newControls = newControls.map((c: FormControl) => ({
            ...c,
            uniqueInRecord: includes(uniqueControlIds, c.controlId) && canAsUniqueWidget(c),
          }));
          if (newControls && newControls.length) {
            state.controls = this.getControls(nextProps, { newControls });
          }
        }

        this.setState(state, () => {
          if (isWorkflow && isRefresh) {
            if (!isEmpty(originControls) && isFunction(control.updateRelationControls)) {
              control.updateRelationControls(control.controlId, originControls);
            }
          }
        });
      },
    });
  }

  refresh = (nextProps?, { needResetControls = true }: RefreshOptions = {}) => {
    this.setState({
      loading: true,
      keywords: undefined,
      isBatchEditing: false,
      selectedRowIds: [],
      pageIndex: 1,
    });
    this.loadRows(nextProps, { needResetControls, isRefresh: true });
    if (get(this, 'searchRef.current.clear')) {
      this.searchRef.current.clear();
    }

    this.dataFormatCacheMap.clear();
  };

  triggerCustomEvent = () => {
    if (isFunction(get(this, 'props.control.triggerCustomEvent'))) {
      get(this, 'props.control.triggerCustomEvent')(ADD_EVENT_ENUM.CHANGE);
    }
  };

  getShowColumns() {
    const { control, treeTableViewData, rows, base = {} } = this.props;
    const { isTreeTableView } = base;
    const { controls } = this.state;
    const hiddenTypes = window.isPublicWorksheet ? [48] : [];
    const { h5showtype } = parseAdvancedSetting(control.advancedSetting);
    let columns = !controls.length
      ? [{}]
      : controls
          .filter((c: FormControl) =>
            browserIsMobile() && h5showtype == '2'
              ? c.type !== 34 &&
                !isRelateRecordTableControl(c) &&
                !_.includes(hiddenTypes.concat(SHEET_VIEW_HIDDEN_TYPES), c.type)
              : _.find(control.showControls, scid => scid === c.controlId) &&
                c.type !== 34 &&
                controlState(c).visible &&
                !isRelateRecordTableControl(c) &&
                !_.includes(hiddenTypes.concat(SHEET_VIEW_HIDDEN_TYPES), c.type),
          )
          .map((c: FormControl) => _.assign({}, c));

    if (isTreeTableView && columns[0]) {
      const appendWidth = getTreeExpandCellWidth(treeTableViewData.maxLevel, rows.length);
      this.expandCellAppendWidth = appendWidth;
      columns[0].appendWidth = appendWidth;
      columns[0].hideFrozen = true;
      columns[0].isTreeExpandCell = true;
    }

    return columns;
  }

  getSheetColumnWidths(control?: FormControl) {
    control = control || this.props.control;
    const columns = this.getShowColumns();
    let widths = {};

    try {
      widths = JSON.parse(control.advancedSetting.widths);
    } catch (err) {
      console.log(err);
    }

    if (isArray(widths)) {
      let result = {};
      columns.forEach((column: FormControl, i: number) => {
        result[column.controlId] = widths[i];
      });
      return result;
    }

    return pick(
      widths,
      columns.map((c: FormControl) => c.controlId),
    );
  }

  newRow = (
    defaultRow?,
    {
      isDefaultValue,
      isCreate,
      isQueryWorksheetFill,
      isImportFromExcel,
    }: {
      // 四个标记同样「原样透传、不做变换」（转交 `rowUpdate`，其缺省语义见该方法），
      // 故显式 undefined 与缺键运行期等价 —— 纯类型放宽，不改默认值/guard/body。
      isDefaultValue?: boolean | undefined;
      isCreate?: boolean | undefined;
      isQueryWorksheetFill?: boolean | undefined;
      isImportFromExcel?: boolean | undefined;
    } = {},
  ) => {
    const tempRowId = !isDefaultValue ? `temp-${uuidv4()}` : `default-${uuidv4()}`;
    const row = this.rowUpdate(
      { row: defaultRow, rowId: tempRowId },
      { isCreate, isQueryWorksheetFill, isImportFromExcel },
    );
    return {
      ...row,
      rowid: tempRowId,
      pid: (defaultRow && defaultRow.pid) || '',
      allowedit: true,
      allowdelete: true,
      addTime: new Date().getTime(),
    };
  };

  copyRow(row: RecordRow) {
    const { addRow } = this.props;
    const rowId = `temp-${uuidv4()}`;
    addRow(
      Object.assign({}, _.omit(copySublistRow(this.state.controls, row), ['updatedControlIds']), {
        rowid: rowId,
        allowedit: true,
        isCopy: true,
        pid: row.pid,
        addTime: new Date().getTime(),
      }),
      row.rowid,
    );
    this.triggerCustomEvent();

    setTimeout(() => {
      if (!this.worksheettable.current) return;
      const activeCell = this.worksheettable.current.table.refs.dom.current.querySelector(
        '.cell.row-id-' + rowId + '.canedit',
      );

      if (activeCell) {
        activeCell.click();
      }
    }, 100);
  }

  // 拖拽排序：由行头拖拽手柄 onMouseDown 触发
  handleRowDragStart = (e: MouseEvent, rowid: string) => {
    const container = _.get(this, 'worksheettable.current.table.refs.dom.current') as HTMLElement | undefined;

    if (!container || !rowid) {
      return;
    }

    const scrollViewport = container.querySelector('.scroll-y .scroll-viewport') as HTMLElement | null;
    this.rowDragManager.start(e, {
      container,
      rowid,
      scrollViewport,
      onDragBegin: () => {
        hideFloatInsertNow();
        hideFloatDragNow();
      },
      onReorder: (fromRowId: string, toRowId: string, position: 'before' | 'after') => {
        const { recordId, masterData, control, store, from, isDraft } = this.props;
        const recordEditing = !!(this.context && this.context.iseditting);
        const viewMode = !!(recordId && !recordEditing);
        const previousRows = viewMode && store ? store.getState().rows.slice() : undefined;
        this.props.moveRow({ fromRowId, toRowId, position, silent: viewMode });
        if (viewMode && store && previousRows) {
          const orderedRows = store.getState().rows.slice();
          const queueKey = `${recordId}:${control.controlId}`;
          const sortQueue = getViewModeSortQueue<RecordRow>(queueKey);
          this.activeViewModeSortQueue = sortQueue;
          sortQueue.enqueue(
            previousRows,
            orderedRows,
            (rowsToSave, done) => {
              const orderedSids = filterEmptyChildTableRows(rowsToSave).map((row: RecordRow) => ({
                sid: row.rowid,
              }));
              updateRelateRecordSorts({
                worksheetId: masterData.worksheetId,
                recordId,
                isDraft: isDraft || from === FROM.DRAFT,
                changes: [{ ...control, editType: 31, value: JSON.stringify(orderedSids) }],
                onComplete: err => done(err),
              });
            },
            rollbackRows => {
              if (!this.isUnmounted) {
                store.dispatch({ type: 'UPDATE_STATE', state: rollbackRows });
                this.props.updateTreeTableViewData?.();
              }
            },
            this,
          );
        }
      },
    });
  };

  // 整行 hover（由表格 onCellEnter 回调，指针进入本行任意单元格即触发）时定位悬浮手柄/插入加号
  handleSublistRowHover = (cellEl: HTMLElement | undefined) => {
    const canDrag = !!this.canDragRow;
    const canInsert = !!this.canInsertRow;

    if (!canDrag && !canInsert) {
      hideFloatInsertNow();
      hideFloatDragNow();
      return;
    }

    if (!cellEl) {
      return;
    }

    const match = (cellEl.className || '').match(/\brow-id-([^\s]+)/);
    const rowid = match && match[1];

    if (!rowid || rowid === 'undefined' || rowid.indexOf('empty') === 0) {
      return;
    }

    showRowFloats({
      cell: cellEl,
      rowid,
      canDrag,
      canInsert,
      onDragStart: this.handleRowDragStart,
      onInsert: this.handleInsertRowAbove,
    });
  };

  // 插入行：在 hover 行的上方插入一条空行（第一行则插到最前）
  handleInsertRowAbove = (rowid: string) => {
    const { rows, addRow, control } = this.props;
    const { maxCount } = this.settings;
    const { enablelimit } = parseAdvancedSetting(control.advancedSetting);
    const realRows = filterEmptyChildTableRows(rows);

    if (realRows.length >= maxCount) {
      alert(enablelimit ? _l('已超过子表最大行数') : _l('最多输入%0条记录', maxCount), 3);
      return;
    }

    const index = _.findIndex(realRows, (r: RecordRow) => r.rowid === rowid);
    const row = this.newRow();
    addRow(row, index <= 0 ? '__HEAD__' : realRows[index - 1].rowid);
    this.triggerCustomEvent();
  };

  copyRows(rows: RecordRow[]) {
    const { addRows } = this.props;
    const newRows: RecordRow[] = rows.map((row: RecordRow) =>
      Object.assign({}, _.omit(copySublistRow(this.state.controls, row), ['updatedControlIds']), {
        rowid: `temp-${uuidv4()}`,
        allowedit: true,
        isCopy: true,
        pid: row.pid,
        addTime: new Date().getTime(),
      }),
    );
    addRows(newRows);
    this.triggerCustomEvent();
  }

  syncLoadingMask() {
    if (this.isUnmounted) return;

    const showLoadingMask =
      !this.loadingMaskDismissed && (this.pendingRowWrites > 0 || Object.values(this.rowsLoading).some(Boolean));

    if (showLoadingMask === this.showLoadingMask) return;

    this.showLoadingMask = showLoadingMask;
    clearTimeout(this.loadingMaskDismissTimer);
    this.setState({ showLoadingMask, canDismissLoadingMask: false });

    if (showLoadingMask) {
      this.loadingMaskDismissTimer = setTimeout(() => {
        this.setState({ canDismissLoadingMask: true });
      }, LOADING_MASK_DISMISS_DELAY);
    }
  }

  dismissLoadingMask = () => {
    if (!this.showLoadingMask || !this.state['canDismissLoadingMask']) return;

    this.loadingMaskDismissed = true;
    this.syncLoadingMask();
  };

  rowUpdate(
    { row, controlId, value, rowId } = {},
    {
      isCreate = false,
      isQueryWorksheetFill = false,
      isImportFromExcel,
      userTriggerChange = true,
    }: {
      isCreate?: boolean | undefined;
      isQueryWorksheetFill?: boolean | undefined;
      isImportFromExcel?: boolean | undefined;
      userTriggerChange?: boolean | undefined;
      // 调用方还会把 control 一起铺进来（handleUpdateCell 那条），这里用不到但得收得下
      [key: string]: any;
    } = {},
  ) {
    const { masterData, recordId } = this.props;
    const { projectId, rules = [] } = this.worksheetInfo;
    const { searchConfig } = this;

    const asyncUpdateCell = (cid: string, newValue: ControlValue) => {
      this.handleUpdateCell(
        {
          control: this.getControl(cid),
          cell: {
            controlId: cid,
            value: newValue,
          },
          row: { rowid: rowId || (row || {}).rowid },
        },
        {
          isQueryWorksheetFill,
          asyncUpdate: true,
          trackLoading: !!row?.needShowLoading,
          userTriggerChange: false,
          updateSuccessCb: (needUpdateRow: RecordRow) => {
            if (isMobile) {
              this.handleRowDetailSave(needUpdateRow);
            }
          },
        },
      );
    };

    let formdata: DataFormat;
    const isNewRecord = isCreate || !row;
    const cacheKey = isNewRecord ? rowId : row?.rowid;

    if (isNewRecord || !cacheKey || !this.dataFormatCacheMap.has(cacheKey)) {
      // 新行计算默认值时使用当前主表快照，不依赖尚未提交的 setState 更新。
      const controls = isNewRecord
        ? handleUpdateDefsourceOfControl({
            recordId,
            relateRecordControl: this.props['control'],
            masterData,
            controls: this.state['controls'].map((c: FormControl) => ({ ...c })),
          })
        : this.state.controls;

      formdata = new DataFormat({
        requestPool: this.requestPool,
        data: controls.map((c: FormControl) => {
          const importedValue = (row || {})[c.controlId];
          let controlValue = importedValue;

          if (_.isUndefined(controlValue) && (isCreate || !row)) {
            controlValue = c.value;
          }

          return {
            ...c,
            isSubList: true,
            isQueryWorksheetFill,
            // 仅对真正导入了非空值的单元格打 isImportFromExcel：未映射/空的列其值来自默认值或计算，
            // 不应被导入守卫保护，否则其首遍计算值会被当作导入值保留，挡掉依赖回填后的二次重算
            isImportFromExcel: isImportFromExcel && !checkCellIsEmpty(importedValue),
            value: controlValue,
          };
        }),
        isCreate: isCreate || !row,
        from: FROM.NEWRECORD,
        rules,
        searchConfig,
        projectId,
        masterData,
        abortController: this.abortController,
        masterRecordRowId: recordId,
        noAutoSubmit: true,
        waitForPendingSearchRequests: !!row?.needShowLoading,
        updateLoadingItems: loadingInfo => {
          if (!row || !row.needShowLoading) return;
          this.rowsLoading[rowId] = !_.every(Object.values(loadingInfo), b => !b);
          this.syncLoadingMask();
        },
        onAsyncChange: (changes, dataFormat) => {
          flushSync(() => {
            if (!_.isEmpty(changes.controlIds)) {
              changes.controlIds.forEach((cid: string) => {
                asyncUpdateCell(cid, changes.value);
              });
            } else if (changes.controlId) {
              asyncUpdateCell(changes.controlId, changes.value);
            }

            if (rowId && row && row.needShowLoading) {
              this.rowsLoading[rowId] = !_.every(Object.values(dataFormat.loadingInfo), b => !b);
              this.syncLoadingMask();
            }
            if (rowId && row && row.needShowLoading) {
              this.rowsLoading[rowId] = !_.every(Object.values(dataFormat.loadingInfo), b => !b);
              this.syncLoadingMask();
            }
          });
        },
      });
      this.dataFormatCacheMap.set(cacheKey, formdata);
    } else {
      formdata = this.dataFormatCacheMap.get(cacheKey);
    }

    if (controlId) {
      // 用户真正编辑该行后，导入/查询填充语义才失效，解除对默认值联动的守卫。
      // 不能在构造后立即清除：关联记录类默认值需异步拉取详情后回填，
      // 立即清除会抢在异步回填之前，导致 isImportFromExcel 守卫失效、导入值被默认值覆盖。
      if (userTriggerChange) {
        formdata.data.forEach((c: FormControl) => {
          c.isImportFromExcel = false;
          c.isQueryWorksheetFill = false;
        });
      }

      formdata.updateDataSource({ controlId, value, userTriggerChange });
    }

    return [
      {
        ...(row || {}),
        rowid: row ? row.rowid : rowId,
        updatedControlIds: _.uniqBy(((row && row.updatedControlIds) || []).concat(formdata.getUpdateControlIds())),
      },
      ...filter(formdata.getDataSource(), c => c.controlId !== 'rowid'),
    ].reduce((a = {}, b = {}) => Object.assign(a, { [b.controlId]: b.value }));
  }

  handleSetPageIndexWhenAddRow(newRowsLength: number) {
    const { pageSize, pageIndex } = this.state;
    let newPageIndex = pageIndex;

    if (this.showAsPages && newRowsLength > pageSize) {
      newPageIndex = Math.ceil(newRowsLength / pageSize);
      if (pageIndex !== newPageIndex) {
        this.setState({ pageIndex: newPageIndex });
      }
    }

    return newPageIndex;
  }

  handleAddRowByLine = () => {
    const { from, control, addRow, rows } = this.props;
    const { pageSize, layoutDirection } = this.state;
    const maxCount = this.settings.maxCount;
    const maxShowRowCount = this.settings.rownum;
    const controlPermission = controlState(control, from);
    const disabled = !controlPermission.editable || control.disabled;
    let { allowadd } = parseAdvancedSetting(control.advancedSetting);
    const filteredRows = filterEmptyChildTableRows(rows);
    const disabledNew = filteredRows.length >= maxCount || disabled || !allowadd;

    if (disabledNew) {
      return;
    }

    const newPageIndex = this.handleSetPageIndexWhenAddRow(filteredRows.length + 1);
    this.updateDefsourceOfControl();
    const row = this.newRow();
    addRow(row);
    setTimeout(() => {
      try {
        if (layoutDirection === 'horizontal') {
          this.worksheettable.current.table.refs.setScroll(0, rows.length + 1 > maxShowRowCount ? 100000 : 0);
        } else {
          this.worksheettable.current.table.refs.setScroll(100000, 0);
        }

        setTimeout(() => {
          if (!this.worksheettable.current || !this.worksheettable.current.table) {
            return;
          }
          const selector =
            layoutDirection === 'horizontal'
              ? '.cell.row-' +
                (this.showAsPages && newPageIndex > 1
                  ? filteredRows.length % (pageSize * (newPageIndex - 1))
                  : filteredRows.length) +
                '.canedit'
              : '.cell.col-' +
                (this.showAsPages && newPageIndex > 1
                  ? (filteredRows.length % (pageSize * (newPageIndex - 1))) + 1
                  : filteredRows.length + 1) +
                '.canedit';
          const activeCell = this.worksheettable.current.table.refs.dom.current.querySelector(selector);

          if (activeCell) {
            activeCell.click();
          }
        }, 100);
      } catch (err) {
        console.log(err);
      }
    }, 100);
  };

  /** `replace` 有解构默认值 `= false`：显式 undefined 与缺键都落成 false，运行期等价，故带 `| undefined`。 */
  handleImport = ({ replace = false }: { replace?: boolean | undefined } = {}) => {
    const { appId, control, masterData, rows, addRows } = this.props;
    const { projectId } = this.worksheetInfo;
    const controls: FormControl[] = this.getShowColumns();

    if (!controls.filter((c: FormControl) => _.includes(CHILD_TABLE_ALLOW_IMPORT_CONTROL_TYPES, c.type)).length) {
      alert(_l('没有支持导入的字段'), 3);
      return;
    }

    importFileToChildTable({
      appId,
      projectId,
      maxCount: this.settings.maxCount,
      worksheetId: masterData.worksheetId,
      controlId: control.controlId,
      dataCount: filterEmptyChildTableRows(rows).length,
      controls,
      onClose: data => {
        if (!_.isArray(data)) {
          return;
        }

        this.loadingMaskDismissed = false;
        this.setState({ loadingMaskText: _l('正在导入数据...') });
        setTimeout(() => {
          const newRows: RecordRow[] = data
            .slice(0, this.settings.maxCount - filterEmptyChildTableRows(rows).length)
            .map(updatedValues =>
              this.newRow(omit({ ...updatedValues, needShowLoading: true }, 'rowid'), {
                isCreate: true,
                isImportFromExcel: true,
              }),
            );

          if (replace) {
            this.handleClearAndSetRows(newRows);
          } else {
            addRows(newRows);
          }
        }, 0);
      },
    });
  };

  handleAddRowsFromRelateRecord = (batchAddControls: FormControl[]) => {
    const { addRows, control, rows, appId } = this.props;
    let { h5showtype, h5abstractids = [] } = parseAdvancedSetting(control.advancedSetting);
    const { entityName } = this.worksheetInfo;
    const { controls } = this.state;
    const relateRecordControl = batchAddControls[0];

    if (!relateRecordControl) {
      return;
    }

    this.updateDefsourceOfControl();
    const tempRow = this.newRow();
    const relateRecord = isMobile ? mobileSelectRecord : selectRecords;
    relateRecord({
      entityName,
      appId,
      canSelectAll: true,
      multiple: true,
      control: relateRecordControl,
      controlId: relateRecordControl.controlId,
      parentWorksheetId: control.dataSource,
      allowNewRecord: false,
      viewId: relateRecordControl.viewId,
      relateSheetId: relateRecordControl.dataSource,
      filterRowIds:
        relateRecordControl.unique || relateRecordControl.uniqueInRecord
          ? (rows || [])
              .map((r: RecordRow) => _.get(safeParse(r[relateRecordControl.controlId], 'array'), '0.sid'))
              .filter(_.identity)
          : [],
      formData: controls
        .map((c: FormControl) => ({ ...c, value: tempRow[c.controlId] }))
        .concat(this.props.masterData.formData),
      onOk: (selectedRecords: RecordRow[]) => {
        const rowsLength = filterEmptyChildTableRows(rows).length;
        this.loadingMaskDismissed = false;
        this.setState({ loadingMaskText: _l('正在添加记录...') });

        if (rowsLength + selectedRecords.length > this.settings.maxCount) {
          alert(_l('最多输入%0条记录，超出的记录不写入', this.settings.maxCount), 3);
        }

        addRows(
          selectedRecords.slice(0, this.settings.maxCount - rowsLength).map((selectedRecord: RecordRow) => {
            const row = this.rowUpdate({
              row: this.newRow({ needShowLoading: true }, { isCreate: true }),
              controlId: relateRecordControl.controlId,
              value: JSON.stringify(formatRecordToRelateRecord(relateRecordControl.relationControls, [selectedRecord])),
            });
            return row;
          }),
        );
        this.handleSetPageIndexWhenAddRow(rowsLength + selectedRecords.length);
        this.triggerCustomEvent();
        setTimeout(() => {
          try {
            const ele = document.querySelector('.mobileSheetRowRecord .recordScroll');

            if (isMobile && ele) {
              const itemHeight =
                h5showtype === '2' ? 36 * ((_.isEmpty(h5abstractids) ? 3 : h5abstractids.length) + 1) : 36;
              ele.scrollTop = ele.scrollTop + (selectedRecords.length - 1) * itemHeight;
            }

            this.worksheettable.current.table.refs.setScroll(0, 100000);
          } catch (err) {
            console.log(err);
          }
        }, 100);
      },
    });
  };

  handleUpdateCell(
    { control, cell, row = {} }: { control: FormControl; cell: FormControl; row?: RecordRow },
    options?: Record<string, any>,
  ) {
    const { rows, updateRow } = this.props;
    const { controls } = this.state;
    const rowData = _.find(rows, (r: RecordRow) => r.rowid === row.rowid);

    if (!rowData) {
      return;
    }

    let { value } = cell;
    let tempRowId;
    const isEmptyRow = row?.rowid?.startsWith('empty');

    if (isEmptyRow) {
      if (this.disabledNew || this.isExceed) {
        return;
      }

      tempRowId = `temp-${uuidv4()}`;
    }

    const newRow = this.rowUpdate(
      {
        // 空行（仅含 rowid）直接转新行时要补 allowedit/allowdelete：rowUpdate 会原样透传这些字段，
        // 不补的话新行 allowedit 为 undefined，canedit 计算为 false —— 编辑失焦后这条记录无法再次编辑。
        row: {
          ...rowData,
          ...(tempRowId ? { rowid: tempRowId, isCreate: true, allowedit: true, allowdelete: true } : {}),
        },
        controlId: cell.controlId,
        value,
      },
      {
        ...options,
        control,
      },
    );

    const update = debounce(
      () => {
        try {
          if (_.isFunction(options['updateSuccessCb'])) options['updateSuccessCb'](newRow);
          updateRow({ rowid: row.rowid, value: newRow }, { asyncUpdate: options.asyncUpdate });
          if (!options.asyncUpdate) this.triggerCustomEvent();
        } finally {
          if (options?.['trackLoading'] && this.pendingRowWrites > 0) {
            this.pendingRowWrites -= 1;
            if (!this.pendingRowWrites) this.syncLoadingMask();
          }
        }
      },
      isUndefined(options.debounceTime) ? 300 : options.debounceTime,
    );

    // 处理新增自定义选项
    if (
      _.includes([WIDGETS_TO_API_TYPE_ENUM.MULTI_SELECT, WIDGETS_TO_API_TYPE_ENUM.DROP_DOWN], control.type) &&
      /{/.test(value)
    ) {
      const newOption = {
        index: control.options.length + 1,
        isDeleted: false,
        key: _.last(JSON.parse(value)),
        ...JSON.parse(_.last(JSON.parse(value))),
      };
      controls.forEach((c: FormControl) => {
        if (c.controlId === control.controlId) {
          c.options = _.uniqBy([...control.options, newOption], 'key');
        }
      });
    }

    if (options?.['trackLoading']) this.pendingRowWrites += 1;
    update();
  }

  handleRowDetailSave = (row: RecordRow, updatedControlIds?: string[]) => {
    const { updateRow, addRow } = this.props;
    const { previewRowIndex, controls } = this.state;
    const newControls = updateOptionsOfControls(
      controls.map((c: FormControl) => ({ ...{}, ...c, value: row[c.controlId] })),
      row,
    );
    this.setState(
      {
        controls: controls.map((c: FormControl) => {
          const newControl = _.find(newControls, { controlId: c.controlId });
          return newControl ? { ...newControl, value: c.value } : c;
        }),
      },
      () => {
        row.updatedControlIds = _.isEmpty(row.updatedControlIds)
          ? updatedControlIds
          : _.uniqBy(row.updatedControlIds.concat(updatedControlIds));
        row.updatedControlIds = row.updatedControlIds.concat(
          controls
            .filter((c: FormControl) =>
              _.find(updatedControlIds, cid => ((c.advancedSetting || {}).defsource || '').includes(cid)),
            )
            .map((c: FormControl) => c.controlId),
        );
        if (previewRowIndex > -1) {
          updateRow({ rowid: row.rowid, value: row });
        } else {
          addRow(row);
        }
      },
    );
  };

  handleSwitch = ({ prev }: { prev?: boolean; next?: boolean }) => {
    const { previewRowIndex } = this.state;
    let newRowIndex;

    if (prev) {
      newRowIndex = previewRowIndex - 1;
    } else {
      newRowIndex = previewRowIndex + 1;
    }

    this.openDetail(newRowIndex);
  };

  openDetail = (index: number) => {
    this.setState({
      previewRowIndex: index,
      recordVisible: true,
      isEditCurrentRow: true,
    });
  };

  handleClearCellError = (key: string, error?: string) => {
    const { cellErrors, persistedCellErrors = {}, updateCellErrors } = this.props;

    if (error) {
      // 二参形式用于"失焦兜底"：把校验错误写入 cellErrors，让主记录保存时也能拦截。
      // 同时标记 persisted：这类非法值没有落进 row 数据，保存时的 row 端校验发现不了，
      // 需要在保存合并时保留（区别于上一次保存写回的必填/规则错误）
      if (cellErrors[key] === error && persistedCellErrors[key] === error) return;
      updateCellErrors(
        {
          ...cellErrors,
          [key]: error,
        },
        { persisted: { [key]: error } },
      );
      return;
    }

    updateCellErrors(_.omit(cellErrors, [key]));
  };

  compareValue(control: FormControl, value1: ControlValue, value2: ControlValue) {
    try {
      if (control && _.includes([26, 27, 48], control.type)) {
        return _.isEqual(
          safeParse(value1, 'array').map((c: FormControl) => c[WIDGET_VALUE_ID[control.type]]),
          safeParse(value2, 'array').map((c: FormControl) => c[WIDGET_VALUE_ID[control.type]]),
        );
      } else {
        return value1 === value2;
      }
    } catch (err) {
      console.log(err);
      return false;
    }
  }

  handleUniqueValidate = (controlId: string, value: ControlValue, rowId: string, backendCheck?: boolean) => {
    const { rows, control, updateCellErrors } = this.props;
    const { controls } = this.state;
    const checkControl = _.find(controls, { controlId });
    const { uniqueControlIds } = parseAdvancedSetting(control.advancedSetting);
    const isUniqueInRecord = !_.find(rowId ? rows.filter((row: RecordRow) => row.rowid !== rowId) : rows, row =>
      this.compareValue(checkControl, row[controlId], value),
    );

    if (_.includes(uniqueControlIds, controlId)) {
      return isUniqueInRecord;
    } else if (!isUniqueInRecord) {
      return false;
    } else if (backendCheck) {
      if (checkControl && checkControl.unique && !checkControl.uniqueInRecord) {
        worksheetAjax
          .checkFieldUnique({
            worksheetId: control.dataSource,
            controlId,
            controlType: checkControl.type,
            controlValue: value,
          })
          .then(res => {
            if (!res.isSuccess && res.data && res.data.rowId !== rowId) {
              // 不唯一。跨记录唯一性由接口判定，row 端校验发现不了，标记 persisted 让保存时保留
              const uniqueError = FORM_ERROR_TYPE_TEXT.UNIQUE(checkControl, true);
              const uniqueErrorKey = `${rowId}-${controlId}`;
              updateCellErrors(
                {
                  ...this.props.cellErrors,
                  [uniqueErrorKey]: uniqueError,
                },
                { persisted: { [uniqueErrorKey]: uniqueError } },
              );
            } else if (res.isSuccess) {
              // 唯一
            }
          });
      }
    } else {
      return true;
    }
    return undefined;
  };

  handleMouseEnter = (event: { currentTarget: HTMLElement }) => {
    const cell = event.currentTarget;
    this.handleMouseLeave();
    if (!cell.matches('.cellControlErrorStatus:not(.focus):not(.isediting):not(.iseditting)')) return;

    const rowId = cell.className.match(/\brow-id-([^\s]+)/)?.[1];
    const controlId = cell.className.match(/\bcontrol-val-([^\s]+)/)?.[1];
    const error = rowId && controlId && this.props['cellErrors']?.[`${rowId}-${controlId}`];

    if (!error) return;

    const tip = document.createElement('div');
    tip.className = 'mdTableErrorTip';
    tip.textContent = error;
    tip.addEventListener('mouseleave', this.handleMouseLeave);
    document.body.appendChild(tip);
    this.cellErrorTip = tip;

    const cellRect = cell.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const { width, height } = tip.getBoundingClientRect();
    const margin = 8;
    const spaceAbove = cellRect.top - margin;
    const spaceBelow = clientHeight - cellRect.bottom - margin;
    const firstRow = cell.classList.contains('row-0');
    const placeBelow = firstRow
      ? spaceBelow >= height || spaceBelow >= spaceAbove
      : spaceAbove < height && spaceBelow > spaceAbove;
    const top = placeBelow ? cellRect.bottom : cellRect.top - height;

    tip.style.top = `${Math.max(margin, Math.min(top, clientHeight - height - margin))}px`;
    tip.style.left = `${Math.max(margin, Math.min(cellRect.left, clientWidth - width - margin))}px`;
  };
  handleCellMouseLeave = (event: JQuery.MouseLeaveEvent<HTMLElement>) => {
    this.handleMouseLeave(event);
  };

  handleMouseLeave = (event?: { relatedTarget?: EventTarget | null | undefined }) => {
    if (event?.relatedTarget instanceof Node && this.cellErrorTip?.contains(event.relatedTarget)) return;

    this.cellErrorTip?.remove();
    this.cellErrorTip = null;
  };
  handleBatchUpdateRecords = ({ tableRows, activeControl } = {}) => {
    const { appId, control, updateRows, rows, clearAndSetRows, updateTreeTableViewData, sortRows, sortConfig } =
      this.props;
    const { selectedRowIds, controls } = this.state;
    const { projectId, worksheetId } = this.worksheetInfo;

    if (!selectedRowIds.length) {
      return;
    }

    const selectedRows: RecordRow[] = selectedRowIds
      .map((rowId: string) => find(tableRows, { rowid: rowId }))
      .filter(_.identity)
      .filter((row: RecordRow) => row.allowedit);

    if (!selectedRows.length) {
      return;
    }

    batchEditRecord({
      appId,
      worksheetId,
      projectId,
      isCharge: control.isCharge,
      selectedRows,
      activeControl,
      defaultWorksheetInfo: {
        entityName: _l('记录'),
        template: { controls: this.getShowColumns() },
      },
      triggerBatchUpdateRecords: ({ needUpdateControls, onClose }) => {
        // 关联记录清空不能用 ''：子表提交格式化时 '' 与 'deleteRowIds: all' 都会被当作 undefined 而无法清空，
        // 必须按「该行当前关联 id」下发 `deleteRowIds: id1,id2`（与单元格清空一致）。各行待删 id 不同，
        // 故不能用单值 updateRows；又因逐行多次 updateRows 会互相覆盖只生效一条，改用 clearAndSetRows 单次提交。
        const relateClearCids = needUpdateControls
          .filter((c: BatchUpdateControl) => c.type === 29 && c.editType === 'clear')
          .map((c: BatchUpdateControl) => c.controlId);
        const baseChanges = needUpdateControls.reduce((acc: Record<string, any>, c: BatchUpdateControl) => {
          if (c.type === 29 && c.editType === 'clear') return acc;
          acc[c.controlId] = c.sourceValue || c.value;
          return acc;
        }, {});

        if (relateClearCids.length) {
          const selectedIdSet = new Set(selectedRows.map((r: RecordRow) => r.rowid));
          const newRows: RecordRow[] = rows.map((row: RecordRow) => {
            if (!selectedIdSet.has(row.rowid)) return row;
            const rowChanges = { ...baseChanges };
            relateClearCids.forEach(cid => {
              const ids = safeParse(row[cid], 'array')
                .map((r: RecordRow) => r.sid)
                .filter(Boolean);
              rowChanges[cid] = ids.length ? `deleteRowIds: ${ids.join(',')}` : '';
            });
            return { ...row, ...rowChanges };
          });
          clearAndSetRows(newRows, { isSetValueFromEvent: true, controls });
          updateTreeTableViewData();
          // clearAndSetRows 会重置展示排序（sortConfig），与原 updateRows 行为不同，这里恢复，避免副作用。
          if (sortConfig && sortConfig.controlId) {
            const sortControl = _.find(controls, { controlId: sortConfig.controlId });

            if (sortControl) {
              sortRows({ control: sortControl, isAsc: sortConfig.isAsc });
            }
          }
        } else {
          updateRows({ rowIds: selectedRowIds, value: baseChanges });
        }
        selectedRowIds.forEach((rowId: string) => {
          this.dataFormatCacheMap.delete(rowId);
        });
        // 批量编辑（含清空）后，被修改单元格的旧格式校验错误（手机/证件等）已不对应新值，需同步清掉 cellErrors，否则失焦时持久化的错误状态会残留。
        const { cellErrors, updateCellErrors } = this.props;

        if (!_.isEmpty(cellErrors)) {
          const clearedKeys = _.flatMap(selectedRowIds, rowId =>
            needUpdateControls.map((c: FormControl) => `${rowId}-${c.controlId}`),
          );

          if (clearedKeys.some(key => key in cellErrors)) {
            updateCellErrors(_.omit(cellErrors, clearedKeys));
          }
        }

        onClose();
      },
    });
  };

  override render() {
    return <TableDimensionAdapterContext.Consumer>{this.renderWithDimensions}</TableDimensionAdapterContext.Consumer>;
  }

  renderWithDimensions = (dimensionAdapter: TableDimensionAdapter | null) => {
    const {
      mode,
      maxHeight,
      cellErrors,
      from,
      recordId,
      viewId,
      control,
      base = {},
      treeTableViewData,
      rows,
      deleteRow,
      deleteRows,
      sortRows,
      addRow,
      updateRow,
      exportSheet,
      mobileIsEdit,
      appId,
      sheetSwitchPermit,
      showSearch,
      showExport,
      updateBase,
      masterData,
      updateTreeNodeExpansion,
      isDraft,
      filterControls = [],
      setFilterControls,
      changes = {},
      enableRules = true,
    } = this.props;
    const { isTreeTableView } = base;
    const isDirty = !!changes.isDirty;
    const { projectId, rules } = this.worksheetInfo;
    const { searchConfig } = this;
    let {
      allowcancel,
      allowedit,
      batchcids,
      allowsingle,
      hidenumber,
      rowheight,
      enablelimit,
      rownum,
      h5showtype,
      h5abstractids,
      titleCenter,
    } = parseAdvancedSetting(control.advancedSetting);
    const { useUserPermission } = this;
    let allowadd = parseAdvancedSetting(control.advancedSetting).allowadd;
    allowadd = allowadd && (useUserPermission ? this.worksheetInfo.allowAdd : true);
    const { maxCount, allowOpenRecord, allowCopy, titleWrap, treeLayerControlId } = this.settings;
    const maxShowRowCount = this.props.maxShowRowCount || rownum;
    const rowHeight = ROW_HEIGHT[rowheight] || 34;
    const { showAsPages } = this;
    const {
      loading,
      error,
      tempSheetColumnWidths,
      previewRowIndex,
      sheetColumnWidths,
      recordVisible,
      controls,
      isBatchEditing,
      selectedRowIds,
      pageSize,
      pageIndex,
      keywords,
      headHeight,
      isEditCurrentRow,
      frozenIndex,
      frozenIndexChanged,
      isMobileSearchFocus,
      isAddRowByLine,
      disableMaskDataControls,
      showLoadingMask,
      canDismissLoadingMask,
      loadingMaskText,
      menuVisible,
      layoutDirection,
    } = this.state;

    const { treeMap = {} } = treeTableViewData;
    // 勾选「列样式与工作表保持一致」后，子表继承其数据管理视图的列样式（列宽 + 对齐方式 + 样式）；
    // 此时忽略字段自身列宽，拖拽列宽仅临时生效、不保存。
    const useColumnStyle = get(control, 'advancedSetting.usecolumnstyle') === '1';
    const inheritedSheetStyles = useColumnStyle
      ? getSheetStylesOfRelateRecordTable({
          control,
          worksheetInfo: this.worksheetInfo,
          manageView: (base as { manageView?: Parameters<typeof getSheetStylesOfRelateRecordTable>[0]['manageView'] })
            .manageView,
        })
      : undefined;
    const columnStyles = useColumnStyle ? get(inheritedSheetStyles, 'columnStyles') : undefined;
    const baseColumnWidths = useColumnStyle ? get(inheritedSheetStyles, 'sheetColumnWidths') || {} : sheetColumnWidths;
    const batchAddControls = batchcids.map(id => _.find(controls, { controlId: id })).filter(_.identity);
    const addRowFromRelateRecords = !!batchAddControls.length;
    const allowAddByLine =
      (_.isUndefined(_.get(control, 'advancedSetting.allowsingle')) && !addRowFromRelateRecords) || allowsingle;
    let allowExport = _.get(control, 'advancedSetting.allowexport');
    allowExport = _.isUndefined(allowExport) || allowExport === '1';
    const controlPermission = controlState(control, from);
    let tableRows = rows.map((row: RecordRow) => {
      if (/^temp/.test(row.rowid)) {
        return row;
      } else if (/^empty/.test(row.rowid)) {
        return { ...row, allowedit: allowadd };
      } else {
        return { ...row, allowedit: allowedit && (useUserPermission ? row.allowedit : true) };
      }
    });
    const originRows: RecordRow[] = tableRows;
    const valueChanged = _.isUndefined(this.props.valueChanged) ? this.state.valueChanged : this.props.valueChanged;
    const disabled = !controlPermission.editable || control.disabled;
    const noColumns = !controls.length;
    const columns = this.getShowColumns();
    const isExceed = filterEmptyChildTableRows(originRows).length >= maxCount;
    const disabledNew = noColumns || disabled || !allowadd;
    this.disabledNew = disabledNew;
    this.isExceed = isExceed;
    const allowBatch = !_.includes([FROM.DEFAULT], from) && this.settings.allowBatch;
    const allowBatchDelete =
      allowcancel || (allowadd && !!originRows.filter((r: RecordRow) => /^temp/.test(r.rowid)).length);
    const allowImport = this.settings.allowImport && !_.includes([FROM.DEFAULT], from);
    const showBatchEdit =
      !isMobile &&
      !disabled &&
      allowBatch &&
      !!filterEmptyChildTableRows(tableRows).length &&
      layoutDirection === 'horizontal';
    const showImport = !isMobile && allowImport && !disabledNew;
    const showAddRowByLine = !isMobile && !disabledNew && allowAddByLine;
    const showSelectRecord = !isMobile && !disabledNew && addRowFromRelateRecords;
    const RowDetailComponent = isMobile ? RowDetailMobile : RowDetail;
    const allowEdit = !disabled && allowedit;
    const allowBatchEditControls = columns.filter(controlBatchCanEdit);
    const showSummary =
      layoutDirection === 'horizontal' &&
      String(get(control, 'advancedSetting.openstatistics')) === '1' &&
      !isTreeTableView &&
      !get(window, 'shareState.shareId') &&
      filterEmptyChildTableRows(tableRows).length > 0;

    if (!columns.length) {
      return <div className="childTableEmptyTag"></div>;
    }

    if (keywords) {
      tableRows = filterRowsByKeywords({ rows: tableRows, controls: controls, keywords });
    }

    // 根据 sortConfig 对 tableRows 进行排序显示，但不修改原始 rows
    const { sortConfig } = this.props;

    if (sortConfig && sortConfig.controlId) {
      const sortControl = _.find(controls, { controlId: sortConfig.controlId });

      if (sortControl) {
        tableRows = handleSortRows(tableRows, sortControl, sortConfig.isAsc);
      }
    }

    let tableData = tableRows;

    if (showAsPages) {
      tableData = tableData.slice((pageIndex - 1) * pageSize, pageIndex * pageSize);
    }

    if (treeLayerControlId) {
      const emptyRows = _.filter(tableRows, (r: RecordRow) => /^empty-/.test(r.rowid));
      tableData = getSheetViewRows(
        { rows: _.filter(tableRows, (r: RecordRow) => !/^empty-/.test(r.rowid)) },
        { treeMap },
      ).concat(emptyRows);
    }

    const rowCount = layoutDirection === 'horizontal' ? tableData.length : columns.length;
    const fullShowTable = rowCount <= maxShowRowCount;
    const { canDragRow, canInsertRow } = canEnableChildTableDragAndInsert({
      layoutDirection,
      isMobile,
      isBatchEditing,
      isTreeTableView: !!isTreeTableView,
      hasSort: !!(sortConfig && sortConfig.controlId),
      hasFilters: !isEmpty(filterControls),
      keywords,
      allowDrag: get(control, 'advancedSetting.rcsorttype') === '1',
      useUserPermission,
      disabled,
      allowadd,
      allowedit,
      disabledNew,
      allowAddByLine: !!allowAddByLine,
      isExceed,
      totalRowCount: filterEmptyChildTableRows(rows).length,
      visibleRealRowCount: filterEmptyChildTableRows(tableData).length,
    });
    // 存到实例上供 onCellEnter 读最新值：表格行 hover 事件在 useEffect 里绑定一次，
    // 若把 canDragRow/canInsertRow 通过闭包传进去，会捕获旧值（如加行前 canDragRow 尚为 false）导致手柄不显示。
    this.canDragRow = canDragRow;
    this.canInsertRow = canInsertRow;
    const effectiveRowHeight = dimensionAdapter?.resolveRowHeight(rowHeight, rowheight) ?? rowHeight;
    const effectiveHeadHeight = headHeight === 34 ? (dimensionAdapter?.resolveHeadHeight?.(34) ?? 34) : headHeight;
    let tableHeight =
      (fullShowTable ? rowCount || 1 : maxShowRowCount) * effectiveRowHeight +
      effectiveHeadHeight +
      (showSummary ? 28 : 0);

    const isHeightCappedByMaxHeight = Boolean(maxHeight && tableHeight > maxHeight);
    if (isHeightCappedByMaxHeight) {
      tableHeight = maxHeight;
    }
    const shouldSetHeightAsRowCount = fullShowTable && !isHeightCappedByMaxHeight;

    let tableFooter;

    if (
      layoutDirection === 'horizontal' &&
      !isMobile &&
      !disabledNew &&
      (allowAddByLine || addRowFromRelateRecords) &&
      !(isExceed || disabledNew)
    ) {
      tableFooter = {
        height: 36,
        comp: (
          <AddRowComp
            className="textTertiary"
            onClick={
              isExceed || disabledNew
                ? () => {}
                : () => {
                    if (allowAddByLine) {
                      this.handleAddRowByLine();
                    } else if (addRowFromRelateRecords) {
                      this.handleAddRowsFromRelateRecord(batchAddControls);
                    }
                  }
            }
          >
            <Icon icon={allowAddByLine ? 'plus' : 'done_all'} className="mRight5 Font14" />
            <span className="hoverShow content ellipsis" style={{ maxWidth: 200 }}>
              {allowAddByLine
                ? layoutDirection === 'horizontal'
                  ? _l('添加一行')
                  : _l('添加一列')
                : _l('选择%0', batchAddControls[0] && batchAddControls[0].controlName)}
            </span>
            {allowAddByLine && addRowFromRelateRecords && (
              <BatchAddOfAddRowComp
                className="hoverShow"
                onClick={e => {
                  this.handleAddRowsFromRelateRecord(batchAddControls);
                  e.stopPropagation();
                }}
              >
                <Icon icon="done_all" className="mRight5 Font16" />
                <span className="content ellipsis" style={{ maxWidth: 200 }}>
                  {_l('选择%0', batchAddControls[0] && batchAddControls[0].controlName)}
                </span>
              </BatchAddOfAddRowComp>
            )}
          </AddRowComp>
        ),
      };
    }

    const tableFooterHeight = tableFooter?.height ?? 0;
    const emptySearchHeight = keywords && !rowCount ? effectiveHeadHeight + 36 : 0;
    // AutoSize measures the width and FixedTable stays in flow, including its scrollbar and footer.
    // Reserve space for the absolute empty search message while leaving the table free to grow.
    const tableContainerStyle = shouldSetHeightAsRowCount
      ? { minHeight: Math.max(tableHeight, emptySearchHeight) + tableFooterHeight }
      : { height: tableHeight + tableFooterHeight };

    const operateComp = (
      <Fragment>
        {showSearch &&
          (isMobile ? (
            <MobileSearchInput
              ref={this.searchRef}
              inputWidth={100}
              searchIcon={
                <IconBtn className="Hand hoverColorPrimary">
                  <Icon icon="search" className="inherit" />
                </IconBtn>
              }
              keywords={keywords}
              className={cx('queryInput', { mobileQueryInput: isMobile })}
              focusedClass={cx({ mRight10: !isMobileSearchFocus })}
              onOk={value => {
                this.setState({ keywords: value, pageIndex: 1 });
              }}
              onClear={() => {
                this.setState({ keywords: '', pageIndex: 1, isMobileSearchFocus: false });
              }}
              onFocus={() => this.setState({ isMobileSearchFocus: isMobile })}
              onBlur={() => this.setState({ isMobileSearchFocus: false })}
            />
          ) : (
            <SearchInput
              className={cx('queryInput', { mobileQueryInput: isMobile })}
              keywords={keywords}
              control={control}
              onSearch={value => {
                this.setState({ keywords: value, pageIndex: 1 });
              }}
            />
          ))}
        {!isMobile &&
          !isTreeTableView &&
          recordId &&
          !control.isCustomButtonFillRecord &&
          !get(window, 'shareState.shareId') &&
          (() => {
            const recordEditing = !!(this.context && this.context.iseditting);
            const dirty = isDirty || valueChanged || recordEditing;
            const tooltipTitle = dirty
              ? _l('存在未保存修改。为避免编辑对象变化，请先保存或取消修改后再调整筛选。')
              : '';

            // 内嵌表与放大弹层共用同一个 control.store（filterControls / rows 同一份），
            // 两边都渲染完整可编辑筛选器并共用同一 filterCompId；通过 controlledFilterControls
            // 把共享的 filterControls 回填到面板，使两处筛选条件与数据始终保持同步。
            return (
              <Tooltip title={tooltipTitle} placement="bottom">
                <span style={{ display: 'inline-block', margin: 'var(--space-1) 5px 0 0' }}>
                  <WorkSheetFilter
                    style={{ paddingTop: 8 }}
                    filterCompId={`childTable-${control.controlId}`}
                    controlledFilterControls={filterControls}
                    className="actionWrap mLeft6"
                    getPopupContainer={() => document.body}
                    zIndex={1000}
                    appId={appId}
                    viewId={control.viewId}
                    projectId={projectId}
                    worksheetId={control.dataSource}
                    columns={columns.map((c, idx: number) => ({ ...c, controlPermissions: '111', row: idx, col: 0 }))}
                    filterResigned={false}
                    showSavedFilters={false}
                    readOnly={dirty}
                    onChange={({ filterControls: next }) => {
                      if (dirty) return;
                      setFilterControls(next);
                      this.setState({ pageIndex: 1 }, () => this.loadRows());
                    }}
                  />
                </span>
              </Tooltip>
            );
          })()}
        {this.defaultDirection === 'vertical' && (
          <Tooltip title={_l('行列转置')} placement="bottom">
            <IconBtn
              className="Hand hoverColorPrimary mLeft6"
              onClick={() =>
                this.setState({ layoutDirection: layoutDirection === 'horizontal' ? 'vertical' : 'horizontal' })
              }
            >
              <Icon icon="table_convert" />
            </IconBtn>
          </Tooltip>
        )}
        {!isMobileSearchFocus &&
          showExport &&
          allowExport &&
          recordId &&
          from !== FROM.DRAFT &&
          !control.isCustomButtonFillRecord &&
          (!_.get(window, 'shareState.shareId') || _.get(window, 'shareState.isPublicWorkflowRecord')) &&
          (!isMobile ? true : disabled) && (
            <ExportSheetButton
              className="mLeft6"
              exportSheet={cb => {
                if (!filterEmptyChildTableRows(tableRows).filter((r: RecordRow) => !/^temp-/.test(r.rowid)).length) {
                  cb();
                  alert(_l('数据为空，暂不支持导出！'), 3);
                  return;
                }

                return exportSheet({
                  worksheetId: this.props.masterData.worksheetId,
                  rowId: recordId,
                  controlId: control.controlId,
                  clientId: window.clientId || sessionStorage.getItem('clientId'),
                  filterControls,
                  fileName:
                    `${((_.last([...document.querySelectorAll('.recordTitle')]) || {}).innerText || '').slice(
                      0,
                      200,
                    )}_${control.controlName}_${moment().format('YYYYMMDDHHmmss')}`.trim() + '.xlsx',
                  onDownload: cb,
                });
              }}
            />
          )}
        {!isMobileSearchFocus && recordId && !valueChanged && (
          <Tooltip title={_l('刷新')} placement="bottom">
            <span
              className="mLeft6 Hand"
              style={{ height: 28 }}
              onClick={() => {
                this.refresh();
              }}
            >
              <IconBtn className="hoverColorPrimary">
                <Icon icon="task-later" />
              </IconBtn>
            </span>
          </Tooltip>
        )}
        {mode !== 'dialog' && from !== FROM.DRAFT && recordId && !isMobile && (
          <Tooltip title={_l('全屏')} placement="bottom">
            <span
              className="mLeft6"
              onClick={() =>
                openChildTable({
                  ...this.props,
                  control,
                  valueChanged,
                  allowEdit: !disabled,
                  worksheetId: this.props.masterData.worksheetId,
                  title:
                    (_.last([...document.querySelectorAll('.recordTitle')]) || {}).innerText ||
                    _.get(this, 'props.masterData.formData')
                      ? getTitleTextFromControls(_.get(this, 'props.masterData.formData'))
                      : '',
                })
              }
            >
              <IconBtn className="Hand hoverColorPrimary">
                <Icon icon="worksheet_enlarge" />
              </IconBtn>
            </span>
          </Tooltip>
        )}
      </Fragment>
    );
    return (
      <ChildTableContext.Provider value={{ rows }}>
        <div
          className="childTableCon"
          ref={con => {
            this.childTableCon = con;
          }}
        >
          {!_.isEmpty(cellErrors) && (
            <span className="errorTip ellipsis" style={isMobile ? { top: -31 } : {}}>
              {' '}
              {_l('请正确填写%0', control.controlName)}{' '}
            </span>
          )}
          {isBatchEditing && !!selectedRowIds.length && (
            <div className="selectedTip">{_l('已选择%0条记录', selectedRowIds.length)}</div>
          )}

          {isMobile ? (
            ''
          ) : (
            <div className="operate">
              {!isBatchEditing ? (
                <Fragment>
                  {showSelectRecord && (
                    <span
                      className={cx('addRowByDialog', { disabled: isExceed || disabledNew })}
                      onClick={
                        isExceed || disabledNew ? () => {} : () => this.handleAddRowsFromRelateRecord(batchAddControls)
                      }
                    >
                      <Icon icon="done_all" className="mRight5 Font16" />
                      <span className="content ellipsis" style={{ maxWidth: 200 }}>
                        {_l('选择%0', batchAddControls[0] && batchAddControls[0].controlName)}
                      </span>
                    </span>
                  )}
                  {showAddRowByLine && (
                    <span
                      className={cx('addRowByLine', { disabled: isExceed || disabledNew })}
                      onClick={isExceed || disabledNew ? () => {} : this.handleAddRowByLine}
                    >
                      <Icon icon="plus" className="mRight5 Font16" />
                      {layoutDirection === 'horizontal' ? _l('添加一行') : _l('添加一列')}
                    </span>
                  )}
                  {showImport && (
                    <Trigger
                      zIndex={1000}
                      popupVisible={menuVisible && !isExceed}
                      // 原来这里写的是 actions={{['click']}}（正确名是 action），rc-trigger 从来不认，
                      // 一直是死代码。只删不改名：改名会让 Trigger 真的获得点击开合行为，属于行为变更。
                      // 开合目前由 popupVisible + onPopupVisibleChange 受控，功能正常。
                      getPopupContainer={() => document.body}
                      onPopupVisibleChange={visible => {
                        this.setState({ menuVisible: visible });
                      }}
                      popup={
                        <Menu
                          style={{ position: 'relative' }}
                          onClickAwayExceptions={['.dropdownButtonIcon']}
                          onClickAway={() => this.setState({ menuVisible: false })}
                        >
                          <MenuItem
                            onClick={() => {
                              if (!isExceed) {
                                this.handleImport();
                              }
                            }}
                          >
                            {_l('增加明细')}
                          </MenuItem>
                          {allowEdit && (
                            <MenuItem
                              onClick={() => {
                                if (!isExceed) {
                                  this.handleImport({ replace: true });
                                }
                              }}
                            >
                              {_l('替换已有明细')}
                            </MenuItem>
                          )}
                        </Menu>
                      }
                      popupClassName="filterTrigger"
                      autoDestroy
                      popupAlign={{
                        offset: [0, 4],
                        points: ['tl', 'bl'],
                        overflow: { adjustY: true },
                      }}
                    >
                      <div className={cx('importFromFile', { disabled: isExceed })}>
                        <Tooltip placement="bottom" title={<span className="preWrap">{_l('导入数据')}</span>}>
                          <div className="content" onClick={isExceed ? () => {} : () => this.handleImport()}>
                            <Icon icon="worksheet_import" className="Font16 textSecondary" />
                          </div>
                        </Tooltip>
                        <DropIcon
                          className="dropdownButtonIcon"
                          onClick={e => {
                            e.stopPropagation();
                            this.setState({ menuVisible: true });
                          }}
                        >
                          <Icon icon="arrow-down" />
                        </DropIcon>
                      </div>
                    </Trigger>
                  )}
                  {showBatchEdit && (allowBatchDelete || allowEdit || (allowadd && allowCopy)) && (
                    <Fragment>
                      {(showImport || showAddRowByLine || showSelectRecord) && <div className="splitter"></div>}
                      <span className="batchEditBtn" onClick={() => this.setState({ isBatchEditing: true })}>
                        {_l('批量操作')}
                      </span>
                    </Fragment>
                  )}
                </Fragment>
              ) : (
                <Fragment>
                  <span
                    className="operateButton exitBatch"
                    onClick={() => this.setState({ isBatchEditing: false, selectedRowIds: [] })}
                    style={{ paddingLeft: 10 }}
                  >
                    <Icon icon="close" className="textTertiary Font18 mRight5" />
                    {_l('退出')}
                  </span>
                  {allowEdit && (
                    <span
                      className={cx('operateButton', {
                        disabled: !selectedRowIds.length || !allowBatchEditControls.length,
                      })}
                      onClick={() => allowBatchEditControls.length && this.handleBatchUpdateRecords({ tableRows })}
                    >
                      {_l('编辑')}
                    </span>
                  )}
                  {allowBatchDelete && (
                    <span
                      className={cx('operateButton', { disabled: !selectedRowIds.length })}
                      onClick={() => {
                        if (selectedRowIds.length) {
                          deleteRows(allowcancel ? selectedRowIds : selectedRowIds.filter(rid => /^temp/.test(rid)), {
                            useUserPermission: useUserPermission && !!recordId,
                          });
                          this.setState({
                            selectedRowIds: [],
                            isBatchEditing: selectedRowIds.length === tableRows.length,
                          });
                        }
                      }}
                    >
                      {_l('删除')}
                    </span>
                  )}
                  {allowadd && allowCopy && (
                    <span
                      className={cx('operateButton', {
                        disabled:
                          !selectedRowIds.length ||
                          filterEmptyChildTableRows(originRows).length >= maxCount ||
                          isTreeTableView,
                      })}
                      onClick={() => {
                        if (
                          !selectedRowIds.length ||
                          filterEmptyChildTableRows(originRows).length >= maxCount ||
                          isTreeTableView
                        ) {
                          return;
                        }

                        if (filterEmptyChildTableRows(tableRows).length + selectedRowIds.length > maxCount) {
                          alert(_l('复制失败，最多输入%0条记录', maxCount), 2);
                          return;
                        }

                        if (selectedRowIds.length) {
                          this.copyRows(
                            selectedRowIds
                              .map((rowId: string) => _.find(tableRows, { rowid: rowId }))
                              .filter(_.identity)
                              .slice(0, maxCount - tableRows.length),
                          );
                          this.setState({ selectedRowIds: [] });
                        }
                      }}
                    >
                      {_l('复制')}
                    </span>
                  )}
                </Fragment>
              )}
              <div className="flex"></div>
              {keywords && <SearchResultNum>{_l('共 %0 行', tableRows.length)}</SearchResultNum>}
              {/* 批量编辑时不能卸载，否则 WorkSheetFilter 内部 reducer 状态丢失，"已筛选"指示消失 */}
              <div className="mTop5 flexRow alignItemsCenter" style={isBatchEditing ? { display: 'none' } : undefined}>
                {operateComp}
              </div>
              {showAsPages && tableRows.length > pageSize && (
                <Pagination
                  allowChangePageSize={false}
                  className="pagination"
                  pageIndex={pageIndex}
                  pageSize={pageSize}
                  allCount={tableRows.length}
                  changePageIndex={value => {
                    this.setState({
                      pageIndex: value,
                    });
                  }}
                  onPrev={() => {
                    this.setState({
                      pageIndex: pageIndex - 1 < 0 ? 0 : pageIndex - 1,
                    });
                  }}
                  onNext={() => {
                    this.setState({
                      pageIndex:
                        pageIndex + 1 > Math.ceil(tableRows.length / pageSize)
                          ? Math.ceil(tableRows.length / pageSize)
                          : pageIndex + 1,
                    });
                  }}
                />
              )}
            </div>
          )}
          {!isMobile && !loading && (
            <div className="Relative" style={tableContainerStyle}>
              <WorksheetTable
                direction={layoutDirection}
                showControlStyle
                showLoadingMask={showLoadingMask}
                showSummary={showSummary}
                loadingMaskChildren={
                  <div className="flexColumn alignItemsCenter justifyContentCenter w100 h100">
                    <span className="childTableIsImportingData">{loadingMaskText}</span>
                    {canDismissLoadingMask && (
                      <Button type="link" size="small" onClick={this.dismissLoadingMask}>
                        {_l('关闭遮罩')}
                      </Button>
                    )}
                  </div>
                }
                isTreeTableView={isTreeTableView}
                treeLayerControlId={treeLayerControlId}
                treeTableViewData={treeTableViewData}
                expandCellAppendWidth={this.expandCellAppendWidth}
                from={from}
                isDraft={isDraft}
                tableType={get(control, 'advancedSetting.sheettype') === '0' ? 'simple' : 'classic'}
                isSubList
                disableValidate={this.props.disableValidate}
                formItemId={this.props.formItemId}
                showAsZebra={false}
                wrapControlName={titleWrap}
                headTitleCenter={titleCenter}
                rules={rules}
                enableRules={enableRules}
                allowAdd={allowadd}
                height={tableHeight}
                fromModule={WORKSHEETTABLE_FROM_MODULE.SUBLIST}
                viewId={viewId}
                onScroll={() => {
                  this.handleMouseLeave();
                  hideFloatInsertNow();
                  hideFloatDragNow();
                }}
                onCellEnter={cellEl => this.handleSublistRowHover(cellEl)}
                onCellLeave={scheduleHideRowFloats}
                columnStyles={columnStyles}
                scrollBarHoverShow
                ref={this.worksheettable}
                setHeightAsRowCount={shouldSetHeightAsRowCount}
                forceScrollOffset={shouldSetHeightAsRowCount && { height: true }}
                clickEnterEditing
                cellErrors={cellErrors}
                clearCellError={this.handleClearCellError}
                cellUniqueValidate={this.handleUniqueValidate}
                fixedColumnCount={frozenIndex}
                lineEditable={!disabled}
                noRenderEmpty={!keywords}
                keyWords={keywords}
                rowHeight={rowHeight}
                rowHeightEnum={rowheight}
                worksheetId={control.dataSource}
                projectId={projectId}
                appId={appId}
                columns={columns.map((c: FormControl) =>
                  disableMaskDataControls[c.controlId]
                    ? {
                        ...c,
                        advancedSetting: Object.assign({}, c.advancedSetting, {
                          datamask: '0',
                        }),
                      }
                    : c,
                )}
                controls={controls}
                cellProps={{
                  recordId,
                  allowCopy: allowCopy && !disabled && allowadd,
                  allowDelete: !disabled && allowcancel,
                  useUserPermission,
                  renderVerticalAddLine:
                    !(isExceed || disabledNew) &&
                    allowAddByLine &&
                    (({ className, style }: { className?: string; [key: string]: any }) => (
                      <div
                        className={cx(className, 'addRowBtnOfVertical Hand')}
                        style={style}
                        onClick={
                          isExceed || disabledNew
                            ? () => {}
                            : () => {
                                if (allowAddByLine) {
                                  this.handleAddRowByLine();
                                } else if (addRowFromRelateRecords) {
                                  this.handleAddRowsFromRelateRecord(batchAddControls);
                                }
                              }
                        }
                      >
                        <Tooltip title={_l('添加一列')}>
                          <div className="IconCon Hand">
                            <Icon icon="plus" className="verticalAddButtonIcon Font16" />
                          </div>
                        </Tooltip>
                      </div>
                    )),
                  onOpenRecord: (index: number) => this.openDetail(index),
                  onDeleteRecord: row => {
                    deleteRow(row.rowid);
                    this.triggerCustomEvent();
                  },
                  onCopyRecord: row => {
                    if (isExceed) {
                      alert(enablelimit ? _l('已超过子表最大行数') : _l('最多输入%0条记录', maxCount), 3);
                      return;
                    }

                    this.copyRow(row);
                  },
                }}
                data={keywords ? filterEmptyChildTableRows(tableData) : tableData}
                sheetColumnWidths={{ ...baseColumnWidths, ...tempSheetColumnWidths }}
                rowHeadWidth={(() => {
                  if (!allowOpenRecord) {
                    return 44;
                  } else return hidenumber && !allowadd && !allowcancel ? 44 : 75;
                })()}
                sheetSwitchPermit={sheetSwitchPermit}
                masterFormData={() => this.props.masterData.formData}
                masterData={() => this.props.masterData}
                sheetViewHighlightRows={[{}, ...selectedRowIds].reduce((a, b) => ({ ...a, [b]: true }))}
                renderRowHead={args => (
                  <RowHead
                    useUserPermission={useUserPermission}
                    showNumber={!hidenumber}
                    lineNumberBegin={showAsPages ? (pageIndex - 1) * pageSize : 0}
                    showCheckbox={
                      isBatchEditing &&
                      !!tableRows.length &&
                      (useUserPermission && !!recordId
                        ? _.get(args.row, 'allowdelete') || (allowadd && allowCopy) || args.rowIndex === -1
                        : true)
                    }
                    {...args}
                    isSelectAll={selectedRowIds.length === tableRows.length}
                    selectedRowIds={selectedRowIds}
                    row={tableData[args.rowIndex]}
                    allowAdd={allowadd}
                    allowCopy={allowCopy}
                    allowCancel={allowcancel}
                    recordId={recordId}
                    changeSheetLayoutVisible={
                      control.isCharge && ((!useColumnStyle && !_.isEmpty(tempSheetColumnWidths)) || frozenIndexChanged)
                    }
                    disabled={disabled}
                    allowOpenRecord={allowOpenRecord}
                    onSelect={(selectedRowId, isAdd = true) => {
                      if (isAdd) {
                        this.setState({ selectedRowIds: _.uniq(selectedRowIds.concat(selectedRowId)) });
                      } else {
                        this.setState({
                          selectedRowIds: selectedRowIds.filter((rowId: string) => rowId !== selectedRowId),
                        });
                      }
                    }}
                    onSelectAll={selectAll => {
                      if (selectAll) {
                        this.setState({
                          selectedRowIds: filterEmptyChildTableRows(tableRows).map((row: RecordRow) => row.rowid),
                        });
                      } else {
                        this.setState({ selectedRowIds: [] });
                      }
                    }}
                    onOpen={(index: number) => this.openDetail(index)}
                    onDelete={() => {
                      deleteRow(args.row.rowid);
                      this.triggerCustomEvent();
                    }}
                    onCopy={() => {
                      if (isExceed) {
                        alert(enablelimit ? _l('已超过子表最大行数') : _l('最多输入%0条记录', maxCount), 3);
                        return;
                      }

                      this.copyRow(args.row);
                    }}
                    saveSheetLayout={({ closePopup }) => {
                      // 两个值都是 JSON 串（后端按字符串存）
                      const changes: { widths?: string; freezeids?: string } = {};

                      if (!useColumnStyle && !_.isEmpty(tempSheetColumnWidths)) {
                        changes.widths = JSON.stringify(
                          pick(
                            { ...sheetColumnWidths, ...tempSheetColumnWidths },
                            columns.map((c: FormControl) => c.controlId),
                          ),
                        );
                      }

                      if (frozenIndexChanged) {
                        changes.freezeids = JSON.stringify([String(frozenIndex)]);
                      }

                      const newControl = {
                        ...control,
                        advancedSetting: {
                          ...control.advancedSetting,
                          ...changes,
                        },
                      };
                      worksheetAjax
                        .editWorksheetControls({
                          worksheetId: this.props.masterData.worksheetId,
                          controls: [
                            { ..._.pick(newControl, ['controlId', 'advancedSetting']), editattrs: ['advancedSetting'] },
                          ],
                        })
                        .then(res => {
                          if (res.data) {
                            closePopup();
                            this.setState({
                              frozenIndexChanged: false,
                              tempSheetColumnWidths: {},
                              sheetColumnWidths: this.getSheetColumnWidths(newControl),
                            });
                            try {
                              if (_.isFunction(_.get(this, 'context.updateWorksheetControls'))) {
                                const updateFn = _.get(this, 'context.updateWorksheetControls');
                                let newResponseControl = res.data.controls.filter(
                                  (c: FormControl) => c.controlId === control.controlId,
                                )[0];

                                if (newResponseControl) {
                                  newResponseControl = {
                                    ...newResponseControl,
                                    relationControls: control.relationControls,
                                  };
                                  updateFn([newResponseControl]);
                                }
                              }
                            } catch (err) {
                              console.log(err);
                            }
                          }
                        });
                    }}
                    resetSheetLayout={() => {
                      this.setState({ tempSheetColumnWidths: {}, frozenIndexChanged: false });
                    }}
                  />
                )}
                renderColumnHead={({ ...rest }) => {
                  const { control, columnIndex, rowIndex, isVertical } = rest;

                  if (isVertical) {
                    return (
                      <RowHeadColumn
                        showRequired={!disabled}
                        columnIndex={rowIndex}
                        control={control}
                        showNumber={!hidenumber}
                        {...rest}
                      />
                    );
                  }

                  const maskData =
                    _.get(control, 'advancedSetting.datamask') === '1' &&
                    _.get(control, 'advancedSetting.isdecrypt') === '1';
                  const controlAllowEdit =
                    _.includes(CONTROL_EDITABLE_WHITELIST, control.type) &&
                    controlState(control).editable &&
                    !SYS.filter(o => o !== 'ownerid').includes(control.controlId);

                  const showEdit = selectedRowIds.length && controlAllowEdit && allowEdit;
                  const showFrozen =
                    frozenIndex === columnIndex ||
                    (frozenIndex !== columnIndex && columnIndex <= maxAllowFrozenColumnIndex);
                  const showRemoveMask = maskData && !get(window, 'shareState.shareId');
                  return (
                    <ColumnHead
                      control={control}
                      disableSort={isTreeTableView}
                      showDropdown={showEdit || showFrozen || showRemoveMask}
                      showRequired={!disabled}
                      isAsc={sortConfig && sortConfig.controlId === control.controlId ? sortConfig.isAsc : undefined}
                      changeSort={sortType => {
                        sortRows({ control, isAsc: sortType });
                      }}
                      renderPopup={({ closeMenu }) => (
                        <Menu
                          className="worksheetColumnHeadMenu"
                          style={{ width: 180 }}
                          // specialFilter={target => target === this.head}
                          onClickAway={closeMenu}
                        >
                          {showFrozen && (
                            <MenuItem
                              onClick={() => {
                                if (window.isPublicApp) {
                                  alert(_l('预览模式下，不能操作'), 3);
                                  return;
                                }

                                console.log(columnIndex);
                                const isFrozen = frozenIndex === columnIndex;
                                this.setState({
                                  frozenIndex: isFrozen ? 0 : columnIndex,
                                  frozenIndexChanged: true,
                                });
                                closeMenu();
                              }}
                            >
                              {frozenIndex === columnIndex && (
                                <Fragment>
                                  <Icon icon="task-new-no-locked" className="Static font16 Font16 mRight6" />
                                  {_l('解冻')}
                                </Fragment>
                              )}
                              {frozenIndex !== columnIndex && columnIndex <= maxAllowFrozenColumnIndex && (
                                <Fragment>
                                  <Icon icon="lock" className="Static font16 Font16 mRight6" />
                                  {_l('冻结')}
                                </Fragment>
                              )}
                            </MenuItem>
                          )}
                          {showRemoveMask && (
                            <MenuItem
                              onClick={() => {
                                addBehaviorLog('worksheetBatchDecode', _.get(base, 'worksheetInfo.worksheetId'), {
                                  controlId: control.controlId,
                                });
                                this.setState({
                                  disableMaskDataControls: { ...disableMaskDataControls, [control.controlId]: true },
                                });
                              }}
                            >
                              <Icon icon="eye_off" className="Static Font16" />
                              {_l('解码')}
                            </MenuItem>
                          )}
                          {showEdit && (
                            <MenuItem
                              onClick={() => {
                                this.handleBatchUpdateRecords({ tableRows, activeControl: control });
                                closeMenu();
                              }}
                            >
                              <Icon icon="hr_edit" className="Static Font16" />
                              {_l('编辑选中记录')}
                            </MenuItem>
                          )}
                        </Menu>
                      )}
                      {...rest}
                    />
                  );
                }}
                renderFooterCell={({ columnIndex, className, style }: { className?: string; [key: string]: any }) => {
                  let childtableControl = [{ type: 'summaryhead' }].concat(columns)[columnIndex];
                  return (
                    <ChildTableSummaryCell
                      className={className}
                      style={style}
                      control={childtableControl}
                      defaultSummaryTypes={getDefaultSummaryTypes(control)}
                      rows={filterEmptyChildTableRows(tableRows)}
                      selectedIds={selectedRowIds}
                    />
                  );
                }}
                updateCell={this.handleUpdateCell}
                onColumnWidthChange={(controlId: string, value) => {
                  this.setState({
                    tempSheetColumnWidths: { ...tempSheetColumnWidths, [controlId]: value },
                  });
                }}
                addNewRow={this.handleAddRowByLine}
                onFocusCell={(row, cellIndex: number) => {
                  if (disabledNew || isExceed) {
                    return;
                  }

                  const isEmptyRow = row.rowid.startsWith('empty');

                  if (isEmptyRow) {
                    updateRow({ rowid: row.rowid, value: this.newRow({}, { isCreate: true }) });
                    setTimeout(() => {
                      const tableDom = get(this.worksheettable, 'current.table.refs.dom.current');
                      const activeCell = tableDom && tableDom.querySelector('.cell.cell-' + cellIndex);

                      if (activeCell) {
                        activeCell.click();
                      }
                    }, 100);
                    return;
                  }

                  if (isDraft) {
                    const enterEditingMode = _.get(this, 'context.enterEditingMode');

                    if (enterEditingMode) {
                      enterEditingMode();
                    }
                  }
                }}
                onUpdateRules={newRules => {
                  updateBase({ worksheetInfo: { ...this.worksheetInfo, rules: newRules } });
                }}
                onCellClick={(_, row, _rowIndex?: number, _columnIndex?: number, { isSpace } = {}) => {
                  const isSimpleMode = get(control, 'advancedSetting.sheettype') === '0';
                  const isEmptyRow = String(get(row, 'rowid') || '').startsWith('empty');

                  if ((isSpace || isSimpleMode) && allowOpenRecord && !isEmptyRow) {
                    const rowId = get(row, 'rowid');
                    const index = findIndex(tableData, { rowid: rowId });
                    if (!Number.isInteger(index) || index < 0) return;
                    this.openDetail(index);
                  }
                }}
                tableFooter={tableFooter}
                actions={{
                  updateTreeNodeExpansion: (row, options = {}) =>
                    updateTreeNodeExpansion(
                      row,
                      Object.assign({}, options, {
                        worksheetId: masterData.worksheetId,
                        recordId,
                      }),
                    ),
                  handleAddNewRecord: (parentRow, { addParentControl } = {}) => {
                    this.updateDefsourceOfControl();
                    const row = this.newRow(
                      {
                        [addParentControl.controlId]: JSON.stringify([
                          {
                            sid: parentRow.rowid,
                            sourcevalue: JSON.stringify(parentRow),
                            type: 8,
                          },
                        ]),
                        pid: parentRow.rowid,
                      },
                      {
                        isCreate: true,
                      },
                    );
                    addRow(row, parentRow.rowid);
                    updateTreeNodeExpansion(parentRow, {
                      forceUpdate: true,
                      getNewRows: () => Promise.resolve([row]),
                      updateRows: ([recordId], changes) => {
                        updateRow({ rowid: recordId, value: changes }, { noRealUpdate: true });
                      },
                    });
                    function getUpRowId() {
                      const childrenRows = filter(tableData, r => r.pid === parentRow.rowid);

                      if (childrenRows.length) {
                        return last(childrenRows).rowid;
                      } else {
                        return parentRow.rowid;
                      }
                    }

                    const upRowId = getUpRowId();
                    const upRowIndex = upRowId && findIndex(tableData, { rowid: upRowId });
                    const tableDom = get(this.worksheettable, 'current.table.refs.dom.current');
                    const scrollY = tableDom && tableDom.querySelector('.scroll-y');

                    if (scrollY) {
                      const newRowBottomToTop = (upRowIndex + 2) * effectiveRowHeight;
                      const conHeight = scrollY.clientHeight;
                      const conScrollTop = scrollY.scrollTop;
                      const newRowVisible = newRowBottomToTop - conScrollTop < conHeight;
                      console.table({ newRowBottomToTop, conHeight, conScrollTop, newRowVisible });
                      if (!newRowVisible) {
                        setTimeout(() => {
                          if (!this.worksheettable.current) return;
                          this.worksheettable.current.table.refs.setScroll(0, newRowBottomToTop + 10 - conHeight);
                        }, 100);
                      }
                    }

                    setTimeout(() => {
                      if (!this.worksheettable.current) return;
                      const activeCell = this.worksheettable.current.table.refs.dom.current.querySelector(
                        '.cell.row-id-' + row.rowid + '.canedit',
                      );

                      if (activeCell) {
                        activeCell.click();
                      }
                    }, 200);
                  },
                }}
                onColumnHeadHeightUpdate={newColumnHeadHeight => {
                  const nextHeadHeight = titleWrap ? newColumnHeadHeight : 34;
                  if (nextHeadHeight !== headHeight) {
                    this.setState({ headHeight: nextHeadHeight });
                  }
                }}
              />
            </div>
          )}
          {isMobile && !loading && (
            <MobileTable
              sheetSwitchPermit={sheetSwitchPermit}
              allowcancel={allowcancel}
              allowadd={allowadd}
              disabled={disabled}
              controlPermission={controlPermission}
              rows={tableRows}
              controls={columns}
              onOpen={this.openDetail}
              isEdit={mobileIsEdit}
              onDelete={deleteRow}
              showNumber={!hidenumber}
              h5showtype={h5showtype}
              h5abstractids={h5abstractids}
              appId={appId}
              worksheetId={control.dataSource}
              rules={rules}
              cellErrors={cellErrors}
              projectId={projectId}
              allowedit={allowedit}
              isAddRowByLine={isAddRowByLine}
              from={from}
              isDraft={isDraft}
              masterData={() => this.props.masterData}
              getMasterFormData={() => this.props.masterData.formData}
              useUserPermission={useUserPermission}
              recordId={recordId}
              updateIsAddByLine={value => this.setState({ isAddRowByLine: value })}
              onSave={this.handleRowDetailSave}
              submitChildTableCheckData={control.submitChildTableCheckData}
            />
          )}
          {loading &&
            (error ? (
              <div className="center textTertiary">{error}</div>
            ) : (
              <div style={{ padding: 10 }}>
                <Skeleton
                  style={{ flex: 1 }}
                  direction="column"
                  widths={['30%', '40%', '90%', '60%']}
                  active
                  itemStyle={{ marginBottom: '10px' }}
                />
              </div>
            ))}

          {isMobile && (
            <div className="operate valignWrapper mTop12">
              {isMobile && !disabledNew && !isExceed && addRowFromRelateRecords && (
                <span
                  className="addRowByDialog h5 ellipsis mRight10"
                  onClick={() => this.handleAddRowsFromRelateRecord(batchAddControls)}
                >
                  <Icon icon="done_all" className="mRight5 Font16" />
                  <span className="content ellipsis" style={{ maxWidth: 200 }}>
                    {_l('选择%0', batchAddControls[0] && batchAddControls[0].controlName)}
                  </span>
                </span>
              )}
              {isMobile && mobileIsEdit && !disabledNew && !isExceed && allowAddByLine && (
                <span
                  className="addRowByLine h5"
                  onClick={() => {
                    this.handleAddRowByLine();
                    this.setState({
                      previewRowIndex: isMobile && keywords ? originRows.length : tableRows.length,
                      recordVisible: h5showtype === '2' ? false : true,
                      isAddRowByLine: true,
                    });
                  }}
                >
                  <Icon icon="plus" className="mRight5 Font16" />
                  {_l('添加')}
                </span>
              )}
              <div
                className={cx('operates', { isMobile })}
                style={{ width: '100%', display: 'flex', justifyContent: 'flex-end' }}
              >
                {operateComp}
              </div>
            </div>
          )}
          {recordVisible && (
            <RowDetailComponent
              widgetStyle={this.worksheetInfo.advancedSetting}
              isEditCurrentRow={isEditCurrentRow}
              masterData={masterData}
              isWorkflow
              ignoreLock={/^(temp|default|empty)/.test((tableData[previewRowIndex] || {}).rowid)}
              visible
              aglinBottom={!!recordId}
              from={from === FROM.DRAFT ? 3 : from}
              isDraft={isDraft}
              worksheetId={control.dataSource}
              projectId={projectId}
              appId={appId}
              searchConfig={searchConfig}
              sheetSwitchPermit={sheetSwitchPermit}
              controlName={control.controlName}
              title={
                previewRowIndex > -1 ? (
                  isMobile ? (
                    <Fragment>
                      <div className="ellipsis">{control.controlName}</div>
                      <div>#{previewRowIndex + 1}</div>
                    </Fragment>
                  ) : (
                    `${control.controlName}#${previewRowIndex + 1}`
                  )
                ) : (
                  _l('创建%0', control.controlName)
                )
              }
              disabled={disabled || (!/^temp/.test(_.get(tableData, `${previewRowIndex}.rowid`)) && !allowedit)}
              isExceed={isExceed}
              mobileIsEdit={mobileIsEdit}
              allowDelete={
                /^temp/.test(_.get(tableData, `${previewRowIndex}.rowid`)) ||
                (allowcancel &&
                  (useUserPermission && !!recordId ? _.get(tableData[previewRowIndex], 'allowdelete') : true))
              }
              controls={controls.map((c: FormControl) => ({
                ...c,
                hidden: !_.includes(control.showControls, c.controlId) ? true : c.hidden,
              }))}
              data={previewRowIndex > -1 ? tableData[previewRowIndex] || {} : this.newRow()}
              switchDisabled={{
                prev: previewRowIndex === 0,
                next:
                  previewRowIndex ===
                  filterEmptyChildTableRows(tableData.filter((r: RecordRow) => !r.isSubListFooter)).length - 1,
              }}
              getMasterFormData={() => this.props.masterData.formData}
              handleUniqueValidate={this.handleUniqueValidate}
              onSwitch={this.handleSwitch}
              onSave={this.handleRowDetailSave}
              onDelete={deleteRow}
              onClose={() => {
                const { previewRowIndex } = this.state;

                // 清理弹窗中编辑的行的缓存，确保行内编辑时使用最新数据
                if (previewRowIndex > -1) {
                  const row = tableData[previewRowIndex];

                  if (row && row.rowid) {
                    this.dataFormatCacheMap.delete(row.rowid);
                  }
                }

                this.setState({ recordVisible: false, isEditCurrentRow: false, previewRowIndex: null });
              }}
              rules={rules}
              openNextRecord={() => {
                this.handleAddRowByLine();
                this.setState({
                  previewRowIndex: isMobile && keywords ? originRows.length : tableRows.length,
                  recordVisible: true,
                });
              }}
            />
          )}
        </div>
      </ChildTableContext.Provider>
    );
  };
}

const mapStateToProps = (state: ChildTableState) => ({
  baseLoading: state.baseLoading,
  base: state.base,
  treeTableViewData: state.treeTableViewData,
  rows: state.rows,
  lastAction: state.lastAction,
  cellErrors: state.cellErrors,
  persistedCellErrors: state.persistedCellErrors,
  sortConfig: state.sortConfig,
  filterControls: state.filterControls,
  changes: state.changes,
});

const mapDispatchToProps = (dispatch: ChildTableDispatch) => ({
  loadRows: bindActionCreators(actions.loadRows, dispatch),
  setOriginRows: bindActionCreators(actions.setOriginRows, dispatch),
  resetRows: bindActionCreators(actions.resetRows, dispatch),
  initRows: bindActionCreators(actions.initRows, dispatch),
  addRow: bindActionCreators(actions.addRow, dispatch),
  addRows: bindActionCreators(actions.addRows, dispatch),
  updateRow: bindActionCreators(actions.updateRow, dispatch),
  updateRows: bindActionCreators(actions.updateRows, dispatch),
  deleteRow: bindActionCreators(actions.deleteRow, dispatch),
  deleteRows: bindActionCreators(actions.deleteRows, dispatch),
  moveRow: bindActionCreators(actions.moveRow, dispatch),
  sortRows: bindActionCreators(actions.sortRows, dispatch),
  clearAndSetRows: bindActionCreators(actions.clearAndSetRows, dispatch),
  exportSheet: bindActionCreators(actions.exportSheet, dispatch),
  updateCellErrors: bindActionCreators(actions.updateCellErrors, dispatch),
  updateBase: bindActionCreators(actions.updateBase, dispatch),
  updateTreeNodeExpansion: bindActionCreators(actions.updateTreeNodeExpansion, dispatch),
  updateTreeTableViewData: bindActionCreators(actions.updateTreeTableViewData, dispatch),
  setFilterControls: bindActionCreators(actions.setFilterControls, dispatch),
});

export default connect(mapStateToProps, mapDispatchToProps)(ChildTable);
