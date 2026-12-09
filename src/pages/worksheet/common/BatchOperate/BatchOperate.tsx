import React from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _, { get, includes } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon, Dialog } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import DeleteConfirm from 'ming-ui/components/DeleteReconfirm';
import { mdNotification } from 'ming-ui/functions';
import worksheetAjax from 'src/api/worksheet';
import processAjax from 'src/pages/workflow/api/process';
import { batchEditRecord } from 'worksheet/common/BatchEditRecord';
import { refreshRecord } from 'worksheet/common/RefreshRecordDialog';
import DropMotion from 'worksheet/components/Animations/DropMotion';
import IconText from 'worksheet/components/IconText';
import { CUSTOM_BUTTOM_CLICK_TYPE } from 'worksheet/constants/enum';
import { copyRow } from 'worksheet/controllers/record';
import { canEditApp, canEditData, isHaveCharge } from 'worksheet/redux/actions/util';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import retryableComponent from 'src/utils/retryableComponent';
import { emitter, getFilledRequestParams } from 'src/utils/common';
import { checkCellIsEmpty } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import { formatQuickFilter } from 'src/utils/filter';
import { handleRecordError } from 'src/utils/record';
import { replaceBtnsTranslateInfo } from 'src/utils/translate';
import { getGroupControlId } from 'src/utils/worksheet';
import ExportList from './ExportList';
import type { ExportListProps } from './ExportList';
import PrintList from './PrintList';
import SubButton from './SubButton';
import './BatchOperate.less';

const Buttons = retryableComponent(() => import('src/pages/worksheet/common/recordInfo/RecordForm/CustomButtonsAutoWidth'));
const BATCH_LOCK_LIMIT = 1000;
const OVERLAY_SELECTOR = [
  '.rc-trigger-popup:not(.rc-trigger-popup-hidden):not(.Tooltip):not(.rc-tooltip)',
  '.ant-popover:not(.ant-popover-hidden)',
  '.ant-dropdown:not(.ant-dropdown-hidden)',
  '.ant-select-dropdown:not(.ant-select-dropdown-hidden)',
  '.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)',
  '.ant-modal-wrap',
  '.ant-drawer-open',
  '.mui-dialog-container',
  '.workSheetRecordInfo',
  '.mdModal',
  '.selectUserBox',
  '.workSheetNewRecord',
].join(', ');
const EDITING_CELL_SELECTOR = '.sheetViewTable .cell.editing, .sheetViewTable .cell.isediting';
const DISMISS_EXCLUDED_SELECTOR =
  '.batchOperateCon, .workSheetRecordInfo, .relateRecordTable, .childTableCon, .scroll-x, .scroll-y, ' +
  '.scroll-x-inner, .scroll-y-inner, .tableFooter, .pagination, .sheetHeader, .viewItems, .quickFilterWrap, ' +
  '.navGroupWrap, button, a, input, textarea, select, [role="button"], .Checkbox, .mdCheckbox';

function hasActiveOverlay(doc: Document): boolean {
  const view = doc.defaultView;
  if (!view) return false;

  return Array.from(doc.querySelectorAll(OVERLAY_SELECTOR)).some(overlay => {
    if (overlay.closest('.ant-tooltip, .Tooltip, .rc-tooltip')) return false;

    const { visibility } = view.getComputedStyle(overlay);
    if (visibility === 'hidden' || visibility === 'collapse') return false;

    for (let el: Element | null = overlay; el; el = el.parentElement) {
      if (view.getComputedStyle(el).display === 'none') return false;
    }
    return true;
  });
}

function isBlankSheetTarget(target: Element): boolean {
  if (target.closest(DISMISS_EXCLUDED_SELECTOR) || !target.closest('.sheetViewTable')) return false;

  const cell = target.closest('.cell');
  return (
    !cell ||
    cell.classList.contains('rowIsEmpty') ||
    cell.classList.contains('emptyRow') ||
    (cell.classList.contains('emptyForResize') && cell.classList.contains('placeholder'))
  );
}

const CancelTextContent = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  .icon {
    margin-right: var(--space-2);
    font-size: var(--font-lg);
    color: var(--color-error);
  }
`;

const ButtonsCon = styled.div`
  position: relative;
  margin-left: var(--space-3);
  padding-left: var(--space-3);
  &:before {
    content: ' ';
    position: absolute;
    top: 8px;
    left: 0px;
    width: 1px;
    height: 13px;
    background-color: var(--color-border-primary);
  }
`;
class BatchOperate extends React.Component<any, any> {
  declare getWorksheetBtnsAjax: ApiResult | undefined;

  conRef = React.createRef<HTMLDivElement>();
  mouseDownPos: { x: number; y: number } | null = null;
  hadOverlayOnMouseDown = false;

  static override propTypes = {
    isCharge: PropTypes.bool,
    appId: PropTypes.string,
    worksheetId: PropTypes.string,
    viewId: PropTypes.string,
    selectedNum: PropTypes.number, // 选中记录数目 仅选中视图所有记录时有效
    allWorksheetIsSelected: PropTypes.bool,
    selectedLength: PropTypes.number,
    onBatchEdit: PropTypes.func,
    onBatchDelete: PropTypes.func,
    rows: PropTypes.array,
    permission: PropTypes.shape({}),
    updateViewPermission: PropTypes.func,
    refreshWorksheetControls: PropTypes.func,
  };
  static defaultProps = {
    clearSelect: () => {},
  };
  constructor(props) {
    super(props);
    this.state = {
      loading: !props.selectedLength,
      select1000: false,
      customButtonExpanded: false,
      customButtonLoading: false,
      customButtons: [],
      templateList: [],
    };
  }

  // 批量复制的回调要知道组件还在不在（见「复制」按钮那里的说明）
  declare unmounted: boolean;

  override componentWillUnmount() {
    this.unmounted = true;
    if (typeof document !== 'undefined') {
      document.removeEventListener('mousedown', this.handleDocumentMouseDown, { capture: true });
      document.removeEventListener('click', this.handleDocumentClick);
      document.removeEventListener('keydown', this.handleDocumentKeyDown);
    }
  }

  override componentDidMount() {
    this.unmounted = false;
    const { appId, worksheetId, viewId, permission, updateViewPermission, onlyShowCustomButtons, selectedLength } = this.props;
    const selectedRow = this.props.selectedRows.length === 1 && this.props.selectedRows[0];

    if (typeof document !== 'undefined' && !onlyShowCustomButtons) {
      document.addEventListener('mousedown', this.handleDocumentMouseDown, { capture: true });
      document.addEventListener('click', this.handleDocumentClick);
      document.addEventListener('keydown', this.handleDocumentKeyDown);
    }

    if (selectedLength && this.state['loading']) {
      this.setState({ loading: false });
    }
    if (selectedLength && !onlyShowCustomButtons && _.isEmpty(permission)) {
      updateViewPermission?.({ appId, worksheetId, viewId });
    }
    if (onlyShowCustomButtons || selectedLength) {
      this.loadCustomButtons(selectedRow ? selectedRow.rowid : undefined);
    }
  }

  isBatchBarVisible(): boolean {
    const { onlyShowCustomButtons, selectedLength, rows = [], permission } = this.props;
    return (
      !onlyShowCustomButtons && Boolean(selectedLength) && rows.length > 0 && !this.state['loading'] && !_.isEmpty(permission)
    );
  }

  handleDocumentMouseDown = (e: MouseEvent) => {
    if (!this.isBatchBarVisible()) return;

    this.mouseDownPos = { x: e.clientX, y: e.clientY };
    // 下拉菜单可能在 mousedown 时收起，当前点击应只关闭菜单。
    this.hadOverlayOnMouseDown = hasActiveOverlay(document);
  };

  handleDocumentClick = (e: MouseEvent) => {
    if (!this.isBatchBarVisible() || e.button !== 0 || e.defaultPrevented) return;

    const hadOverlay = this.hadOverlayOnMouseDown;
    const downPos = this.mouseDownPos;
    this.hadOverlayOnMouseDown = false;
    this.mouseDownPos = null;

    if (hadOverlay || hasActiveOverlay(document)) return;
    if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
    if (typeof window !== 'undefined' && window.getSelection?.()?.toString().trim()) return;

    const target = e.target instanceof Element ? e.target : null;
    if (!target || !target.isConnected) return;

    const sheetRoot = this.conRef.current?.closest('.worksheetSheet');
    if (sheetRoot && !sheetRoot.contains(target)) return;
    if ((sheetRoot || document).querySelector(EDITING_CELL_SELECTOR)) return;

    if (isBlankSheetTarget(target)) this.props['clearSelect']();
  };

  handleDocumentKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !this.isBatchBarVisible()) return;

    const activeElement = document.activeElement;
    if (
      activeElement?.matches('input, textarea, select') ||
      (activeElement instanceof HTMLElement && activeElement.isContentEditable) ||
      hasActiveOverlay(document)
    ) {
      return;
    }

    const sheetRoot = this.conRef.current?.closest('.worksheetSheet');
    if ((sheetRoot || document).querySelector(EDITING_CELL_SELECTOR)) return;

    this.props['clearSelect']();
  };

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      const { appId, worksheetId, viewId, permission, updateViewPermission = () => {} } = prevProps;

      if (
        this.state['select1000'] &&
        (this.props['worksheetId'] !== worksheetId ||
          this.props['viewId'] !== viewId ||
          this.props['selectedLength'] !== prevProps.selectedLength ||
          this.props['allWorksheetIsSelected'] !== prevProps.allWorksheetIsSelected ||
          !_.isEqual(_.map(this.props['selectedRows'], 'rowid'), _.map(prevProps.selectedRows, 'rowid')))
      ) {
        this.setState({ select1000: false });
      }

      if (this.props.worksheetId !== prevProps.worksheetId || this.props.viewId !== prevProps.viewId) {
        this.setState({
          customButtons: [],
        });
      }

      let needReloadButtons = false;
      const nextSelectedRow = this.props.selectedRows.length === 1 && this.props.selectedRows[0];
      const nowSelectedRow = prevProps.selectedRows.length === 1 && prevProps.selectedRows[0];
      let updateRowId;

      if (
        (!nowSelectedRow && nextSelectedRow) ||
        (nowSelectedRow && nextSelectedRow && nowSelectedRow.rowid !== nextSelectedRow.rowid)
      ) {
        updateRowId = nextSelectedRow.rowid;
        needReloadButtons = true;
      } else if (nowSelectedRow && !nextSelectedRow && this.props.selectedRows.length) {
        needReloadButtons = true;
      }

      if (this.props.viewId === prevProps.viewId && this.props.selectedLength && !prevProps.selectedLength) {
        needReloadButtons = true;
        this.setState({
          loading: false,
        });

        if (_.isEmpty(permission)) {
          updateViewPermission({
            appId,
            worksheetId,
            viewId,
          });
        }
      }

      if (needReloadButtons) {
        this.loadCustomButtons(updateRowId);
      }
    }
  }

  loadCustomButtons(rowId?: string) {
    const { appId, worksheetId, viewId } = this.props;
    this.setState({
      customButtonLoading: true,
    });
    if (viewId) {
      if (this.getWorksheetBtnsAjax && this.getWorksheetBtnsAjax.abort) {
        this.getWorksheetBtnsAjax.abort();
      }

      this.getWorksheetBtnsAjax = worksheetAjax.getWorksheetBtns({
        appId,
        worksheetId,
        viewId,
        rowId,
      });
      const request = this.getWorksheetBtnsAjax;
      request.then(data => {
        if (this.unmounted || this.getWorksheetBtnsAjax !== request || this.props.viewId !== viewId || this.props.worksheetId !== worksheetId) return;
        this.setState({
          customButtonLoading: false,
          // 过滤已停用的按钮（status === 0）
          customButtons: replaceBtnsTranslateInfo(appId, data).filter(
            btn =>
              btn.status !== 0 &&
              (btn.clickType === CUSTOM_BUTTOM_CLICK_TYPE.IMMEDIATELY ||
                btn.clickType === CUSTOM_BUTTOM_CLICK_TYPE.CONFIRM ||
                (btn.writeObject === 1 && btn.writeType === 1)),
          ),
        });
      }).catch(() => {
        if (!this.unmounted && this.getWorksheetBtnsAjax === request) this.setState({ customButtonLoading: false });
      });
    }
  }

  triggerCustomBtn(btn, isAll) {
    const { worksheetId, viewId, selectedRows, filters = {}, filtersGroup, quickFilter, navGroupFilters } = this.props;
    const { filterControls, keyWords, searchType } = filters;
    let args = { isAll };

    if (isAll) {
      args = {
        ...args,
        viewId,
        filterControls,
        keyWords,
        navGroupFilters,
        filtersGroup,
      };
      args.fastFilters = (_.isArray(quickFilter) ? quickFilter : []).map(f =>
        _.pick(f, [
          'controlId',
          'dataType',
          'spliceType',
          'filterType',
          'dateRange',
          'value',
          'values',
          'minValue',
          'maxValue',
        ]),
      );
    }

    if (searchType === 2) {
      args.filterControls = [
        {
          controlId: 'ownerid',
          dataType: 26,
          filterType: 2,
          spliceType: 1,
          values: [md.global.Account.accountId],
        },
      ];
    }

    processAjax
      .startProcess(
        getFilledRequestParams(
          {
            appId: worksheetId,
            sources: selectedRows.map((item: RecordRow) => item.rowid),
            triggerId: btn.btnId,
            pushUniqueId: _.get(window, 'md.global.Config.pushUniqueId'),
            ...args,
          },
          _.get(filters, 'requestParams'),
        ),
      )
      .then(data => {
        if (!data) {
          mdNotification.error({
            title: _l('批量操作"%0"', btn.name),
            description: _l('失败，所有记录都不满足执行条件，或流程尚未启用'),
            duration: 3,
          });
        }
      });
  }

  handleTriggerCustomBtn = btn => {
    const { allWorksheetIsSelected } = this.props;

    if (btn.clickType === CUSTOM_BUTTOM_CLICK_TYPE.IMMEDIATELY) {
      // 立即执行
      this.triggerCustomBtn(btn, allWorksheetIsSelected);
    } else if (btn.clickType === CUSTOM_BUTTOM_CLICK_TYPE.CONFIRM) {
      // 二次确认
      Dialog.confirm({
        className: 'customButtonConfirm',
        title: btn.confirmMsg,
        okText: btn.sureName,
        cancelText: btn.cancelName,
        onOk: () => {
          this.triggerCustomBtn(btn, allWorksheetIsSelected);
        },
      });
    }
  };

  handleUpdateWorksheetRow = (args, callback = () => {}) => {
    const {
      appId,
      worksheetId,
      viewId,
      filters,
      quickFilter,
      navGroupFilters,
      filtersGroup,
      allWorksheetIsSelected,
      selectedRows,
      reload,
      updateRows,
      getWorksheetSheetViewSummary,
      refreshWorksheetControls,
    } = this.props;
    const rowIds = selectedRows.map((row: RecordRow) => row.rowid);
    const isEditSingle = rowIds.length === 1 && !allWorksheetIsSelected;
    const controls: FormControl[] =
      rowIds.length === 1 ? args.newOldControl : args.newOldControl.filter(c => !checkCellIsEmpty(c.value));
    delete args.newOldControl;
    const updateArgs = {
      ...args,
      appId,
      viewId,
      worksheetId,
      rowIds,
      controls,
    };

    if (isEditSingle) {
      updateArgs.newOldControl = controls;
      updateArgs.rowId = rowIds[0];
      delete updateArgs.controls;
      delete updateArgs.rowIds;
    }

    if (allWorksheetIsSelected) {
      delete args.rowIds;
      updateArgs.isAll = true;
      updateArgs.excludeRowIds = selectedRows.map((row: RecordRow) => row.rowid);
      updateArgs.filterControls = filters.filterControls;
      updateArgs.keyWords = filters.keyWords;
      updateArgs.searchType = filters.searchType;
      updateArgs.fastFilters = (quickFilter || []).map(f =>
        _.pick(f, [
          'controlId',
          'dataType',
          'spliceType',
          'filterType',
          'dateRange',
          'value',
          'values',
          'minValue',
          'maxValue',
        ]),
      );
      updateArgs.navGroupFilters = navGroupFilters;
      updateArgs.filtersGroup = filtersGroup;
    }

    (isEditSingle ? worksheetAjax.updateWorksheetRow : worksheetAjax.updateWorksheetRows)(
      getFilledRequestParams(updateArgs, _.get(filters, 'requestParams')),
    ).then(data => {
      callback();
      if ((isEditSingle ? data.resultCode === 1 : data.successCount === selectedRows.length) && !args.noAlert) {
        alert(_l('修改成功'));
      } else if (isEditSingle && data.resultCode !== 1) {
        handleRecordError(data.resultCode);
      } else if (!isEditSingle && data.successCount === 0 && !args.noAlert) {
        alert(_l('选中记录不满足条件'), 2);
      }

      if (data.resultCode !== 1 && !data.isSuccess) return;
      if (_.find(controls, item => _.includes([10, 11], item.type) && /color/.test(item.value))) {
        refreshWorksheetControls();
      }

      if (allWorksheetIsSelected || args.hasFilters || _.find(controls, c => includes([29, 19, 23, 24], c.type))) {
        reload();
      } else {
        updateRows(
          rowIds,
          [{}, ...controls].reduce((a, b) =>
            Object.assign({}, a, { [b.controlId]: isEditSingle ? get(data, `data.${b.controlId}`, []) : b.value }),
          ),
        );
      }

      getWorksheetSheetViewSummary();
    });
  };

  handlePrintQrCode = ({ printType = 1 } = {}) => {
    const { isCharge } = this.props;

    if (window.isPublicApp) {
      alert(_l('预览模式下，不能操作'), 3);
      return;
    }

    const { appId, viewId, controls, selectedRows, worksheetInfo } = this.props;
    const { projectId, worksheetId, name } = worksheetInfo;
    const disablePrint = !window.isChrome && !window.isFirefox && !window.isSafari;

    if (window.isMDClient) {
      alert(_l('客户端不支持此功能，请使用Chrome、Firefox或其他国产浏览器'), 3);
      return;
    }

    if (disablePrint) {
      alert(_l('当前浏览器不支持此功能，请使用Chrome、Firefox或其他国产浏览器'), 3);
      return;
    }

    const options = {
      isCharge,
      printType,
      appId,
      viewId,
      worksheetId,
      projectId,
      worksheetName: name,
      controls,
      selectedRows,
      ...this.getFilterArgs(),
    };
    void import('worksheet/common/PrintQrBarCode').then(
      ({ printQrBarCode }) => printQrBarCode(options),
      () => alert(_l('加载失败，请重试'), 3),
    );
  };

  findLastId(ids) {
    const { rows } = this.props;
    const indexList = ids.map(id => _.findIndex(rows, row => row.rowid === id));
    return rows[_.max(indexList)].rowid;
  }

  getFilterArgs() {
    const { filters = {}, quickFilter, navGroupFilters } = this.props;
    return {
      filterControls: filters.filterControls,
      fastFilters: quickFilter,
      navGroupFilters,
    };
  }

  override render() {
    const {
      type,
      buttonType,
      buttonsConStyle = {},
      isCharge,
      pageSize,
      appId,
      worksheetId,
      viewId,
      rows = [],
      view,
      controls,
      filters,
      quickFilter,
      navGroupFilters,
      filtersGroup,
      worksheetInfo,
      count,
      selectedRows,
      selectedLength,
      allWorksheetIsSelected,
      onlyShowCustomButtons,
      permission,
      clearSelect,
      sheetSwitchPermit,
      refresh,
      addRecord,
      setHighLightOfRows,
      permissionType,
      changeToSelectCurrentPageFromSelectAll,
    } = this.props;
    // funcs
    const { reload, updateRows, hideRows, getWorksheetSheetViewSummary } = this.props;
    const { projectId, entityName, roleType } = worksheetInfo;
    const { select1000, customButtonLoading } = this.state;
    let { customButtons } = this.state;
    customButtons = customButtons.filter(b => !b.disabled);
    const selectedRow = selectedRows.length === 1 && selectedRows[0];
    const showExport = isOpenPermit(permitList.export, sheetSwitchPermit, viewId);
    const showCusTomBtn =
      isOpenPermit(permitList.execute, sheetSwitchPermit, viewId) && !customButtonLoading && !!customButtons.length;
    const canDelete =
      isOpenPermit(permitList.delete, sheetSwitchPermit, viewId) &&
      permission &&
      permission.canRemove &&
      (!selectedRow || selectedRow.allowdelete);
    const canEdit =
      !_.isEmpty(permission) && permission.canEdit && isOpenPermit(permitList.batchEdit, sheetSwitchPermit, viewId);
    const canCopy =
      !_.isEmpty(permission) && permission.canEdit && isOpenPermit(permitList.copy, sheetSwitchPermit, viewId);
    const showCodePrint = isOpenPermit(permitList.QrCodeSwitch, sheetSwitchPermit, viewId);
    const showSystemPrint = isOpenPermit(permitList.recordPrintSwitch, sheetSwitchPermit, viewId);
    const customButtonComp = (
      <ButtonsCon className="flex" style={buttonsConStyle}>
        <Buttons
          type={buttonType}
          isCharge={isCharge}
          count={selectedLength}
          buttons={customButtons}
          listgroup={_.get(view, 'advancedSetting.listgroup')}
          listbtns={_.get(view, 'advancedSetting.listbtns')}
          appId={appId}
          viewId={viewId}
          recordId={selectedRows.length === 1 && selectedRows[0].rowid}
          projectId={projectId}
          worksheetId={worksheetId}
          selectedRows={selectedRows}
          isAll={allWorksheetIsSelected}
          handleTriggerCustomBtn={this.handleTriggerCustomBtn}
          handleUpdateWorksheetRow={this.handleUpdateWorksheetRow}
          changeToSelectCurrentPageFromSelectAll={pageSize < count && changeToSelectCurrentPageFromSelectAll}
        />
      </ButtonsCon>
    );
    const selectedTip = (
      <div className="selected">
        <span className="selectedStatus">
          {(() => {
            if (allWorksheetIsSelected) {
              if (select1000) {
                return _l(`已选择 ${md.global.SysSettings.worktableBatchOperateDataLimitCount} 条数据`);
              }

              if (selectedLength === -1) {
                return _l(`已选择"%0"所有%1`, view.name, entityName);
              }

              return _l(`已选择"%0"所有 %1 条%2`, view.name, selectedLength, entityName);
            }

            return _l('已选择本页 %0 条%1', selectedLength, entityName);
          })()}
        </span>
        <Tooltip placement="bottom" title={_l('取消选择')}>
          <span
            className="clearSelectBtn Hand"
            role="button"
            tabIndex={0}
            aria-label={_l('取消选择')}
            onClick={() => clearSelect()}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                clearSelect();
              }
            }}
          >
            <Icon icon="close" className="Font14" />
          </span>
        </Tooltip>
      </div>
    );

    function handleLock(isLock: boolean) {
      const hasAuthRowIds = selectedRows
        .filter((item: RecordRow) => (item.allowdelete || item['allowDelete']) && Boolean(item['sys_lock']) !== isLock)
        .slice(0, BATCH_LOCK_LIMIT)
        .map(item => item.rowid);

      if (!allWorksheetIsSelected && !hasAuthRowIds.length) {
        alert(_l('没有可以%0的记录', isLock ? _l('锁定') : _l('解锁')), 3);
        return;
      }

      const args = {
        appId,
        viewId,
        worksheetId,
        rowIds: hasAuthRowIds,
        updateType: isLock ? 41 : 42,
      };

      if (allWorksheetIsSelected) {
        delete args.rowIds;
        args.isAll = true;
        args.excludeRowIds = selectedRows.map((row: RecordRow) => row.rowid);
        args.filterControls = filters.filterControls;
        args.fastFilters = (_.isArray(quickFilter) ? quickFilter : []).map(f =>
          _.pick(f, [
            'controlId',
            'dataType',
            'spliceType',
            'filterType',
            'dateRange',
            'value',
            'values',
            'minValue',
            'maxValue',
          ]),
        );
        args.navGroupFilters = navGroupFilters;
        args.keyWords = filters.keyWords;
        args.searchType = filters.searchType;
      }

      worksheetAjax
        .updateWorksheetRows(getFilledRequestParams(args, _.get(filters, 'requestParams')))
        .then(res => {
          if (res.isSuccess) {
            if (!allWorksheetIsSelected && res.successCount !== hasAuthRowIds.length) {
              alert(isLock ? _l('已锁定 %0 条记录', res.successCount) : _l('已解锁 %0 条记录', res.successCount));
            } else {
              alert(isLock ? _l('锁定成功') : _l('解锁成功'));
            }
            reload();
          } else {
            alert(isLock ? _l('锁定失败') : _l('解锁失败'), 3);
          }
        })
        .catch(() => {
          alert(isLock ? _l('锁定失败') : _l('解锁失败'), 3);
        });
    }

    if (onlyShowCustomButtons) {
      return !customButtonLoading && !!customButtons.length && customButtonComp;
    }

    return (
      <DropMotion
        duration={200}
        style={{ position: 'absolute', width: '100%', top: 0, left: 0, right: 0, zIndex: 2 }}
        visible={this.isBatchBarVisible()}
      >
        <div ref={this.conRef} className={cx('batchOperateCon', { single: type === 'single' })}>
          {type !== 'single' && selectedTip}
          <div className="operate flexRow">
            {type === 'single' && selectedTip}
            {permission && canEdit && (!selectedRow || selectedRow.allowedit) && (
              <IconText
                dataEvent="edit"
                icon="hr_edit"
                text={_l('编辑')}
                onClick={() => {
                  if (window.isPublicApp) {
                    alert(_l('预览模式下，不能操作'), 3);
                    return;
                  }

                  const batchLimit = md.global.SysSettings.worktableBatchOperateDataLimitCount;
                  const needsConfirmation = selectedLength > batchLimit || selectedLength === -1;
                  const handleEdit = () => {
                    batchEditRecord({
                      appId,
                      viewId,
                      projectId,
                      isCharge,
                      view,
                      worksheetId,
                      searchArgs: filters,
                      quickFilter,
                      navGroupFilters,
                      filtersGroup,
                      allWorksheetIsSelected,
                      batchLimit,
                      updateRows,
                      getWorksheetSheetViewSummary,
                      reloadWorksheet: reload,
                      onOpen: () => {
                        if (
                          needsConfirmation &&
                          allWorksheetIsSelected &&
                          !this.unmounted &&
                          this.props['selectedRows'] === selectedRows &&
                          this.props['selectedLength'] === selectedLength &&
                          this.props['allWorksheetIsSelected'] === allWorksheetIsSelected &&
                          this.props['viewId'] === viewId &&
                          this.props['worksheetId'] === worksheetId
                        ) {
                          this.setState({ select1000: true });
                        }
                      },
                      onDismiss: () => {
                        if (!this.unmounted && this.state['select1000']) this.setState({ select1000: false });
                      },
                      selectedRows,
                      worksheetInfo: worksheetInfo,
                    });
                  };

                  if (needsConfirmation) {
                    Dialog.confirm({
                      title: (
                        <span style={{ fontWeight: 500, lineHeight: '1.5em' }}>
                          {_l('最大支持批量执行%0行记录，是否只选中并执行前%0行数据？', batchLimit)}
                        </span>
                      ),
                      onOk: handleEdit,
                    });
                  } else {
                    handleEdit();
                  }
                }}
              />
            )}
            {!allWorksheetIsSelected && permission && canCopy && (!selectedRow || selectedRow.allowedit) && (
              <IconText
                dataEvent="copy"
                icon="copy"
                text={_l('复制')}
                onClick={() => {
                  if (window.isPublicApp) {
                    alert(_l('预览模式下，不能操作'), 3);
                    return;
                  }

                  // 原来这里「批量复制不能超过20行」直接拦下 —— 那是前端自己的限制，后端没有，
                  // 现在整页（最多 500 行）一次发给后端（原因见 controllers/record.ts 的 copyRow 上方）
                  Dialog.confirm({
                    title: _l('您确认复制这%0条记录吗？', selectedRows.length),
                    onOk: () => {
                      const rowIds = selectedRows.map((r: RecordRow) => r.rowid);
                      copyRow(
                        {
                          worksheetId,
                          viewId,
                          rowIds,
                        },
                        newRows => {
                          // 多行复制要等后端全部写完才回来。这期间如果已经离开这张表（组件卸载），或切到了别的表 / 视图，
                          // 新行不能再插进界面 —— addRecord 插的是 store 里【当前】那张表。新行已经真实存在，回到这里就能看到
                          // 取回调发生这一刻的 props，不是点「复制」时的
                          const {
                            worksheetId: currentWorksheetId,
                            viewId: currentViewId,
                            rows: currentRows = [],
                            pageSize: currentPageSize,
                          } = this.props;
                          if (this.unmounted || currentWorksheetId !== worksheetId || currentViewId !== viewId) {
                            return;
                          }

                          // 新行插在原行后面会让这一页超过每页条数时，改为按当前页重新取：
                          // 原来一律本地插入，一页 50 行复制 20 行就显示 70 行，直到手动刷新才恢复成 50 行。
                          // 重新取之后，新行出现在视图排序真正把它们排到的位置（可能在别的页）。
                          // 放得下时照旧插在原行后面并高亮，方便一眼看到复制出来的行。
                          if (getGroupControlId(view) || currentRows.length + newRows.length > currentPageSize) {
                            refresh();
                            return;
                          }

                          addRecord(newRows, this.findLastId(rowIds));
                          clearSelect();
                          setHighLightOfRows(newRows.map((r: RecordRow) => r.rowid));
                        },
                      );
                    },
                  });
                }}
              />
            )}
            <PrintList
              {...{
                isCharge,
                showCodePrint,
                showSystemPrint,
                appId,
                worksheetId,
                projectId,
                viewId,
                controls,
                selectedRows: selectedRows.length ? selectedRows : rows,
                selectedRowIds: selectedRows.map((r: RecordRow) => r.rowid),
                count: count,
                allowLoadMore: allWorksheetIsSelected,
                selectedLength,
              }}
              {...this.getFilterArgs()}
            />
            {showExport && <ExportList {...(this.props as ExportListProps)} />}
            {canDelete && (
              <IconText
                dataEvent="delete"
                className="delete"
                icon="trash"
                text={_l('删除')}
                onClick={() => {
                  if (window.isPublicApp) {
                    alert(_l('预览模式下，不能操作'), 3);
                    return;
                  }

                  const batchLimit = md.global.SysSettings.worktableBatchOperateDataLimitCount;

                  function handleDelete(thoroughDelete?: boolean) {
                    const hasAuthRowIds = selectedRows
                      .filter((item: RecordRow) => (item.allowdelete || item['allowDelete']) && !item['sys_lock'])
                      .slice(0, thoroughDelete ? undefined : batchLimit)
                      .map(item => item.rowid);

                    if (!allWorksheetIsSelected && hasAuthRowIds.length === 0) {
                      alert(_l('无权限删除选择的记录'), 3);
                    } else {
                      const args = {
                        appId,
                        viewId,
                        worksheetId,
                        isAll: allWorksheetIsSelected,
                        thoroughDelete,
                      };

                      if (args.isAll) {
                        args.excludeRowIds = selectedRows.map((item: RecordRow) => item.rowid);
                        args.fastFilters = formatQuickFilter(_.isArray(quickFilter) ? quickFilter : []);
                        args.navGroupFilters = navGroupFilters;
                        args.filterControls = filters.filterControls;
                        args.filtersGroup = filters.filtersGroup;
                        args.keyWords = filters.keyWords;
                        args.searchType = filters.searchType;
                      } else {
                        args.rowIds = hasAuthRowIds;
                      }

                      worksheetAjax
                        .deleteWorksheetRows(getFilledRequestParams(args, _.get(filters, 'requestParams')))
                        .then(res => {
                          if (res.isSuccess) {
                            emitter.emit('ROWS_UPDATE');
                            if (allWorksheetIsSelected && res.successCount === 0) {
                              alert(_l('无权限删除选择的记录'), 3);
                            } else if (!allWorksheetIsSelected && res.successCount !== selectedRows.length) {
                              alert(_l('已删除 %0 条记录', res.successCount));
                            } else if (allWorksheetIsSelected) {
                              alert(_l('删除成功，锁定或无删除权限的记录已被忽略'));
                            } else {
                              alert(_l('删除成功'));
                            }

                            if (
                              allWorksheetIsSelected ||
                              res.successCount !== hasAuthRowIds.length ||
                              hasAuthRowIds.length === pageSize ||
                              hasAuthRowIds.length === rows.length ||
                              getGroupControlId(view)
                            ) {
                              reload();
                            } else {
                              clearSelect();
                              hideRows(hasAuthRowIds);
                              getWorksheetSheetViewSummary();
                            }
                          } else {
                            alert(_l('批量删除失败'), 3);
                          }
                        })
                        .catch(() => {
                          alert(_l('批量删除失败'), 3);
                        });
                    }
                  }

                  const configOptions = {
                    title: <span className="Red">{_l('批量删除%0', entityName)}</span>,
                    buttonType: 'danger',
                    description:
                      selectedLength <= batchLimit && selectedLength !== -1
                        ? _l(
                            '%0天内可在 回收站 找回已删除%1。未锁定且有删除权限的%1才可被删除。',
                            md.global.SysSettings.worksheetRowRecycleDays,
                            entityName,
                          )
                        : _l(
                            '批量操作单次最大支持%0行记录。点击“确认”将删除前%0行未锁定且有删除权限的记录，删除后%1天内可在 回收站 找回。',
                            batchLimit,
                            md.global.SysSettings.worksheetRowRecycleDays,
                          ),
                    onOk: () => handleDelete(),
                  };

                  if (isHaveCharge(permissionType) && selectedLength > batchLimit) {
                    configOptions.onlyClose = true;
                    configOptions.cancelType = 'danger-gray';
                    configOptions.onCancel = () => {
                      DeleteConfirm({
                        footer: isCharge ? undefined : null,
                        clickOmitText: false,
                        style: { width: 560 },
                        bodyStyle: { marginLeft: 36 },
                        title: (
                          <div className="Bold flexRow alignItemsCenter">
                            <Icon icon="error" className="error" style={{ fontSize: '28px', marginRight: '8px' }} />
                            {_l('彻底删除所有%0行记录', selectedLength)}
                          </div>
                        ),
                        description: (
                          <div style={{ marginLeft: 36 }}>
                            <span style={{ color: 'var(--color-text-title)', fontWeight: 'bold' }}>
                              {_l('此操作将彻底删除所有数据，不可从回收站中恢复！')}
                            </span>
                            {_l(
                              '当前所选记录数量超过%0行，数据不会进入回收站而直接进行彻底删除。此操作只有应用管理员可以执行。',
                              batchLimit,
                            )}
                            <div className="Bold textPrimary mTop18">{_l('注意:')}</div>
                            <ul className="mTop10 9 mLeft4 Font14">
                              <li style={{ listStyle: 'inside' }}>{_l('将直接物理删除，永远无法恢复')}</li>
                              <li style={{ listStyle: 'inside' }}>{_l('所选记录中锁定或无删除权限的记录将被跳过')}</li>
                              <li style={{ listStyle: 'inside' }}>
                                {_l('其他表与已删除记录的关联关系不会被清除，记录将显示为“已删除”')}
                              </li>
                              <li style={{ listStyle: 'inside' }}>{_l('彻底删除不触发工作流、同步任务')}</li>
                            </ul>
                            {!isCharge && <div className="textPrimary mTop20">{_l('你没有权限进行此操作！')}</div>}
                          </div>
                        ),
                        data: isCharge ? [{ text: _l('我已了解注意事项，并确认彻底删除数据'), value: 1 }] : [],
                        onOk: () => handleDelete(true),
                      });
                      return;
                    };

                    configOptions.cancelText = (
                      <CancelTextContent>
                        <Icon icon="error" />
                        {_l('彻底删除所有%0', entityName)}
                      </CancelTextContent>
                    );
                  }

                  Dialog.confirm(configOptions);
                }}
              />
            )}

            {showCusTomBtn ? customButtonComp : <div className="flex" />}
            <Tooltip placement="bottom" title={_l('刷新视图')}>
              <Icon
                icon="task-later"
                className="refreshBtn refresh textTertiary Font18 pointer hoverColorPrimary mTop5 mRight12"
                onClick={() => {
                  refresh({ noClearSelected: true, updateWorksheetControls: true });
                }}
              />
            </Tooltip>
            {(canEditApp(permissionType) || //管理员|开发者
              canEditData(permissionType)) && ( //运营者
              <SubButton
                className="mTop4"
                list={[
                  {
                    text: _l('校准数据'),
                    icon: 'architecture',
                    onClick: () => {
                      if (window.isPublicApp) {
                        alert(_l('预览模式下，不能操作'), 3);
                        return;
                      }

                      refreshRecord({
                        controls,
                        appId,
                        viewId,
                        projectId,
                        view,
                        worksheetId,
                        searchArgs: filters,
                        quickFilter,
                        navGroupFilters,
                        allWorksheetIsSelected,
                        updateRows,
                        getWorksheetSheetViewSummary,
                        reloadWorksheet: reload,
                        selectedRows,
                        worksheetInfo: worksheetInfo,
                        clearSelect,
                      });
                    },
                  },
                  ...(roleType === 2
                    ? [
                        {
                          text: _l('锁定'),
                          icon: 'lock',
                          onClick: () => {
                            if (window.isPublicApp) {
                              alert(_l('预览模式下，不能操作'), 3);
                              return;
                            }

                            Dialog.confirm({
                              title: _l('批量锁定%0', entityName),
                              description: _l('已选中%0条记录。一次最多处理%1条记录。', selectedLength, BATCH_LOCK_LIMIT),
                              onOk: () => handleLock(true),
                            });
                          },
                        },
                        {
                          text: _l('解锁'),
                          icon: 'task-new-no-locked',
                          onClick: () => {
                            if (window.isPublicApp) {
                              alert(_l('预览模式下，不能操作'), 3);
                              return;
                            }

                            Dialog.confirm({
                              title: _l('批量解锁%0', entityName),
                              description: _l('已选中%0条记录。一次最多处理%1条记录。', selectedLength, BATCH_LOCK_LIMIT),
                              onOk: () => handleLock(false),
                            });
                          },
                        },
                      ]
                    : []),
                ]}
              >
                <Icon icon="more_horiz" className="textTertiary Font18 pointer hoverColorPrimary mRight12" />
              </SubButton>
            )}
          </div>
        </div>
      </DropMotion>
    );
  }
}

export default BatchOperate;
