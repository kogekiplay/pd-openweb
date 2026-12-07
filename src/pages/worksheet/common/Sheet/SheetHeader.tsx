import { Fragment, useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useKey } from 'react-use';
import { Popover } from 'antd';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _, { get } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import SheetDesc from 'worksheet/common/SheetDesc';
import RightInMotion from 'worksheet/components/Animations/RightInMotion';
import SearchInput from 'worksheet/components/SearchInput';
import selectIconDialog from 'worksheet/components/selectIconDialog';
import { VIEW_DISPLAY_TYPE } from 'worksheet/constants/enum';
import {
  addNewRecord,
  clearChartId,
  refreshSheet,
  refreshWorksheetControls,
  updateFilters,
  updateWorksheetInfo,
} from 'worksheet/redux/actions';
import { deleteSheet, updateSheetList, updateSheetListAppItem } from 'worksheet/redux/actions/sheetList';
import * as sheetviewActions from 'worksheet/redux/actions/sheetview';
import { isHaveCharge } from 'worksheet/redux/actions/util';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { getAppSectionData, getAppSectionRef } from 'src/pages/PageHeader/util';
import type { RootState } from 'src/redux/types';
import { navigateTo } from 'src/router/navigateTo';
import { getTranslateInfo } from 'src/utils/app';
import { getAppFeaturesVisible } from 'src/utils/common';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import retryableComponent from 'src/utils/retryableComponent';
import { needHideViewFilters } from 'src/utils/filter';
import { getHighAuthSheetSwitchPermit } from 'src/utils/worksheet';
import { findSheet } from 'src/utils/worksheet';

const BatchOperate = retryableComponent(() => import('worksheet/common/BatchOperate'));
const SheetDescPreview = retryableComponent(() =>
  import(/* webpackChunkName: "worksheet-desc-preview" */ 'ming-ui/components/RichText'),
);

function withRetryableImport<Props extends object>(load: () => Promise<{ default: ComponentType<Props> }>) {
  let cached: ComponentType<Props> | undefined;
  let pending: Promise<ComponentType<Props>> | undefined;

  return function DeferredHeaderControl(props: Props & { loadWhen?: boolean }) {
    const { loadWhen = true, ...controlProps } = props;
    const [Control, setControl] = useState(() => cached);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
      if (!loadWhen || Control || failed) return undefined;
      let active = true;
      pending ??= load().then(({ default: component }) => {
        cached = component;
        return component;
      }).finally(() => {
        pending = undefined;
      });
      pending.then(
        component => { if (active) setControl(() => component); },
        () => { if (active) setFailed(true); },
      );
      return () => { active = false; };
    }, [loadWhen, Control, failed]);

    if (Control) return <Control {...(controlProps as Props)} />;
    return loadWhen && failed ? (
      <button type="button" className="actionWrap" onClick={() => setFailed(false)}>{_l('重试')}</button>
    ) : null;
  };
}

const Statistics = withRetryableImport(() => import('statistics'));
const Discussion = withRetryableImport(() => import('worksheet/common/Discussion'));
const WorkSheetFilter = withRetryableImport(() => import('worksheet/common/WorkSheetFilter'));
const WorksheetDraft = withRetryableImport(() => import('src/pages/worksheet/common/WorksheetDraft'));
const ImportMenu = withRetryableImport(() => import('./ImportMenu'));
const SheetMoreOperate = withRetryableImport(() => import('./SheetMoreOperate'));

const Con = styled.div`
  display: flex;
  padding-left: 10px;
  padding-right: var(--space-5);
  height: 44px;
  background-color: var(--color-background-primary);
  align-items: center;
  position: relative;
`;

const VerticalCenter = styled.div`
  display: flex;
  align-items: center;
  .actionWrap {
    display: flex;
    border-radius: var(--radius-sm);
    padding: 5px 5px;
    margin-right: var(--space-2);
    cursor: pointer;
    &:hover {
      background: var(--color-background-secondary) !important;
      .icon {
        color: var(--color-primary) !important;
      }
    }
    &.draftEntry {
      padding-top: 0;
      padding-bottom: 0;
      height: 28px;
      &:hover {
        .draftTxt {
          color: var(--color-primary-text) !important;
        }
      }
    }
  }
  .actionIcon {
    color: var(--color-text-tertiary) !important;
    border-radius: var(--radius-sm);

    &:hover {
      background: var(--color-background-secondary) !important;
      .icon {
        color: var(--color-primary) !important;
      }
    }
  }
`;

function SheetHeader(props) {
  const {
    appPkg,
    worksheetInfo,
    controls,
    sheetSwitchPermit,
    isSingleView = false,
  }: { controls: FormControl[]; [key: string]: any } = props;
  const { type, appId, groupId, view, viewId, isCharge, views } = props;
  // functions
  const {
    isDevAndOps,
    onlyBatchOperate,
    chartId,
    updateSheetList,
    updateFilters,
    updateWorksheetInfo,
    refreshSheet,
    openNewRecord,
    updateSheetListAppItem,
    sheetViewData = {},
    sheetFetchParams = {},
    sheetViewConfig = {},
    filters,
    quickFilter,
    navGroupFilters,
    filtersGroup,
    updateRows,
    hideRows,
    updateViewPermission,
    getWorksheetSheetViewSummary,
    changePageIndex,
    refresh,
    refreshWorksheetControls,
    addRecord,
    setHighLightOfRows,
    clearChartId,
    clearSelect,
    changeToSelectCurrentPageFromSelectAll,
  } = props;
  const { pageSize, sortControls } = sheetFetchParams;
  const updateFiltersWithView = args => updateFilters(args, view);
  const {
    worksheetId,
    desc,
    resume,
    remark,
    projectId,
    allowAdd,
    entityName,
    roleType,
    advancedSetting = {},
  } = worksheetInfo;
  const name = getTranslateInfo(appId, null, worksheetId).name || worksheetInfo.name || '';
  const cache = useRef({});
  // 四个都是布尔可见性标志，必须给初值 false：不给的话状态类型被推成 undefined，
  // setX(true/false) 全是 TS2345。运行时等价——importVisible 是唯一喂给 Trigger
  // popupVisible 的，而它的 onPopupVisibleChange 已接回 state（否则 undefined→false
  // 会把 Trigger 从非受控切成受控、弹层再也打不开）。
  const [sheetDescVisible, setSheetDescVisible] = useState(false);
  const [statisticsVisible, setStatisticsVisible] = useState(false);
  const [discussionVisible, setDiscussionVisible] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [descIsEditing, setDescIsEditing] = useState(false);
  const [inFull, setInFull] = useState(false);
  const [resumeInfo, setResumeInfo] = useState({});
  const [importTooltipVisible, setImportTooltipVisible] = useState(false);
  const sheetList = [1, 3].includes(appPkg.currentPcNaviStyle) ? getAppSectionData(groupId) : props.sheetList;
  const sheet = findSheet(worksheetId, sheetList) || {};
  const lastSheetSwitchPermit =
    isHaveCharge(appPkg.permissionType) && viewId === worksheetId
      ? getHighAuthSheetSwitchPermit(sheetSwitchPermit, worksheetId)
      : sheetSwitchPermit;
  const canNewRecord = isOpenPermit(permitList.createButtonSwitch, lastSheetSwitchPermit) && allowAdd;
  const canFilter = isOpenPermit(permitList.filterSwitch, lastSheetSwitchPermit);
  const canStats = isOpenPermit(permitList.statsSwitch, lastSheetSwitchPermit);
  const showPublic = isOpenPermit(permitList.statisticsSwitch, lastSheetSwitchPermit);
  const showSelf = isOpenPermit(permitList.statisticsSelfSwitch, lastSheetSwitchPermit);
  const canImportSwitch = isOpenPermit(permitList.importSwitch, lastSheetSwitchPermit) && !window.isPublicApp;
  const { rows, count, permission, rowsSummary, pageCountAbnormal }: { rows: RecordRow[]; [key: string]: any } =
    sheetViewData;
  const { allWorksheetIsSelected, sheetSelectedRows = [] } = sheetViewConfig;

  const selectIcon = () => {
    selectIconDialog({
      projectId,
      className: 'sheetSelectIconWrap',
      isActive: true,
      name: worksheetInfo.name,
      appItem: sheet,
      icon: sheet.icon,
      appId,
      groupId,
      workSheetId: worksheetId,
      updateWorksheetInfo: (_id, data) => {
        updateWorksheetInfo(data);
      },
      updateSheetListAppItem: updateSheetListAppItem,
      updateSheetList: updateSheetList,
    });
  };

  useEffect(() => {
    const resumeInfo = resume ? JSON.parse(resume) : {};
    setResumeInfo(resumeInfo);
  }, [resume]);

  useEffect(() => {
    cache.current.canNewRecord = canNewRecord;
  }, [canNewRecord]);

  useEffect(() => {}, []);

  let selectedLength = allWorksheetIsSelected ? count - sheetSelectedRows.length : sheetSelectedRows.length;

  if (allWorksheetIsSelected && pageCountAbnormal) {
    selectedLength = -1;
  }

  const batchOperateComp = !!selectedLength && (
    <BatchOperate
      key={`${worksheetId}:${viewId}`}
      type={type}
      isCharge={isCharge}
      pageCountAbnormal={pageCountAbnormal}
      permissionType={_.get(appPkg, 'permissionType')}
      isLock={_.get(appPkg, 'isLock')}
      appId={appId}
      worksheetId={worksheetId}
      viewId={viewId}
      view={view}
      count={count}
      controls={controls}
      filters={filters}
      quickFilter={quickFilter}
      pageSize={pageSize}
      navGroupFilters={navGroupFilters}
      filtersGroup={filtersGroup}
      sortControls={sortControls}
      worksheetInfo={worksheetInfo}
      permission={(permission || {})[viewId]}
      allWorksheetIsSelected={allWorksheetIsSelected}
      rows={rows}
      selectedRows={sheetSelectedRows}
      selectedLength={selectedLength}
      updateViewPermission={updateViewPermission}
      sheetSwitchPermit={lastSheetSwitchPermit}
      rowsSummary={rowsSummary}
      updateRows={updateRows}
      hideRows={hideRows}
      getWorksheetSheetViewSummary={getWorksheetSheetViewSummary}
      reload={() => {
        changePageIndex(1);
        refresh();
      }}
      clearSelect={clearSelect}
      refresh={refresh}
      refreshWorksheetControls={refreshWorksheetControls}
      addRecord={addRecord}
      setHighLightOfRows={setHighLightOfRows}
      changeToSelectCurrentPageFromSelectAll={changeToSelectCurrentPageFromSelectAll}
    />
  );
  useKey('Enter', e => {
    if (e.ctrlKey) {
      if (
        !document.querySelector('.workSheetNewRecord,.ant-modal-root') &&
        e.target.tagName.toLowerCase() === 'body' &&
        cache.current.canNewRecord
      ) {
        openNewRecord();
      }
    }
  });
  if (onlyBatchOperate) {
    return batchOperateComp || null;
  }

  const { ln } = getAppFeaturesVisible();
  return (
    <Fragment>
      <Con className="sheetHeader">
        {batchOperateComp}
        <div className="headerLeft flex">
          {!ln && <span className="mLeft10" />}
          <span className={cx('fixed pointer', { hide: !ln })}>
            {appPkg.currentPcNaviStyle === 2 ? (
              <Tooltip title={_l('退出全屏')} shortcut={window.isMacOs ? '⌘/' : 'Ctrl+/'} placement="bottom">
                <Icon
                  className="fullRotate hoverGray Font20"
                  icon="close_fullscreen"
                  onClick={() => {
                    window.disabledSideButton = true;
                    navigateTo(`/app/${appId}/${groupId}`);
                  }}
                />
              </Tooltip>
            ) : (
              <Tooltip
                title={inFull ? _l('退出全屏') : _l('应用全屏')}
                shortcut={window.isMacOs ? '⌘/' : 'Ctrl+/'}
                placement="bottom"
              >
                <Icon
                  className={cx('fullRotate hoverGray', inFull ? 'Font20' : 'Font17')}
                  icon={inFull ? 'close_fullscreen' : 'open_in_full'}
                  onClick={() => {
                    if (inFull) {
                      window.disabledSideButton = true;
                      setInFull(false);
                      document.querySelector('#wrapper').classList.remove('fullWrapper');
                    } else {
                      setInFull(true);
                      document.querySelector('#wrapper').classList.add('fullWrapper');
                    }
                  }}
                />
              </Tooltip>
            )}
          </span>
          <span className="title ellipsis Font17 textPrimary Bold" title={name || ''}>
            {name || ''}
          </span>
          {desc && !resumeInfo.value ? (
            <Popover
              arrow={{ pointAtCenter: true }}
              title={null}
              placement="bottomLeft"
              classNames={{ root: 'sheetDescPopoverOverlay' }}
              content={
                <div
                  className="popoverContent"
                  style={{ maxHeight: (document.body?.clientHeight || window.innerHeight) / 2 }}
                >
                  <SheetDescPreview
                    data={desc ? getTranslateInfo(appId, null, worksheetId).description || desc || '' : ''}
                    disabled={true}
                  />
                </div>
              }
            >
              <Icon
                icon="info"
                className="Hand sheetDesc"
                onClick={() => {
                  setDescIsEditing(false);
                  setSheetDescVisible(true);
                }}
              />
            </Popover>
          ) : (
            <span className="InlineBlock" />
          )}
          <SheetDesc
            title={_l('工作表说明')}
            isCharge={isCharge}
            permissionType={_.get(appPkg, 'permissionType')}
            cacheKey="sheetIntroDescription"
            visible={sheetDescVisible}
            worksheetId={worksheetId}
            isEditing={descIsEditing}
            setDescIsEditing={setDescIsEditing}
            desc={
              descIsEditing ? desc || '' : desc ? getTranslateInfo(appId, null, worksheetId).description || desc : ''
            }
            data={worksheetInfo}
            resume={resume}
            remark={remark}
            onClose={() => {
              setSheetDescVisible(false);
            }}
            onSave={(value, resume) => {
              if (!value && resume) {
                setSheetDescVisible(false);
              }

              updateWorksheetInfo({ desc: value, resume });
            }}
          />
          <SheetMoreOperate
            sheet={sheet}
            isCharge={isCharge}
            appId={appId}
            groupId={groupId}
            viewId={viewId}
            worksheetInfo={worksheetInfo}
            controls={controls}
            sheetSwitchPermit={lastSheetSwitchPermit}
            // funcs
            setSheetDescVisible={value => {
              isCharge && setDescIsEditing(value);
              setSheetDescVisible(value);
            }}
            selectIcon={selectIcon}
            updateWorksheetInfo={updateWorksheetInfo}
            reloadWorksheet={() => refreshSheet(view)}
            isLock={_.get(appPkg, 'isLock')}
            permissionType={_.get(appPkg, 'permissionType')}
            deleteSheet={data => {
              if ([1, 3].includes(appPkg.currentPcNaviStyle)) {
                const singleRef = getAppSectionRef(data.groupId);
                singleRef.dispatch(deleteSheet(data));
              } else {
                props.deleteSheet(data);
              }
            }}
          />
        </div>
        {viewId && (
          <VerticalCenter>
            {needHideViewFilters(view) ? null : (
              <Fragment>
                {String(view.viewType) !== VIEW_DISPLAY_TYPE.map && !isSingleView && (
                  <SearchInput
                    triggerWhenBlurWithEmpty
                    keyWords={filters.keyWords}
                    viewId={viewId}
                    className="queryInput worksheetQueryInput mRight8"
                    showCaseSensitive
                    onOk={(value, { isCaseSensitive = false } = {}) => {
                      updateFiltersWithView({
                        keyWords: (value || '').trim(),
                        requestParams: {
                          ignorecase: isCaseSensitive ? '0' : '1',
                        },
                      });
                    }}
                    onClear={() => {
                      updateFiltersWithView({ keyWords: '', requestParams: { ignorecase: '1' } });
                    }}
                  />
                )}
                {!(String(get(view, 'viewType')) === '2' && get(view, 'advancedSetting.hierarchyViewType') === '3') && (
                  <Fragment>
                    {chartId ? (
                      <span
                        className={cx('worksheetFilterBtn colorPrimary bgColorPrimaryTransparent active filterEntry')}
                      >
                        <Icon icon="worksheet_filter" />
                        <span className="selectedFilterName ellipsis">{_l('来自统计图的筛选')}</span>
                        <Icon
                          icon="close"
                          className="resetFilterBtn hoverColorPrimaryDark"
                          onClick={() => {
                            location.search = '';
                          }}
                        />
                      </span>
                    ) : canFilter ? (
                      <WorkSheetFilter
                        className="actionWrap filterEntry"
                        isSingleView={isSingleView}
                        chartId={chartId}
                        isCharge={isCharge}
                        appPkg={appPkg}
                        sheetSwitchPermit={lastSheetSwitchPermit}
                        appId={appId}
                        viewId={viewId}
                        projectId={projectId}
                        worksheetId={worksheetId}
                        columns={controls}
                        zIndex={1000}
                        filterResigned={false} // 筛选---人员层不显示离职栏
                        persistFilterToUrl={!isSingleView} // 仅主视图工具栏将选中的筛选器落 url
                        onChange={({ searchType, filterControls }) => {
                          updateFiltersWithView({ searchType, filterControls });
                        }}
                        clearChartId={clearChartId}
                      />
                    ) : null}
                  </Fragment>
                )}
              </Fragment>
            )}
            {canStats && !window.isPublicApp && (showPublic || (showSelf && !md.global.Account.isPortal)) && (
              <Tooltip placement="bottom" title={_l('统计')}>
                <span className="actionWrap staticsEntry">
                  <Icon
                    className={cx('openStatisticsBtn textTertiary Font18 actionIcon', {
                      colorPrimary: statisticsVisible,
                    })}
                    icon="worksheet_column_chart"
                    onClick={() => setStatisticsVisible(!statisticsVisible)}
                  />
                </span>
              </Tooltip>
            )}
            {/* 工作表讨论权限 && 工作表日志权限 */}
            {!window.isPublicApp &&
              !md.global.Account.isPortal &&
              !!isOpenPermit(permitList.discussSwitch, lastSheetSwitchPermit) && (
                <Tooltip placement="bottom" title={_l('讨论')}>
                  <span className="actionWrap discussionEntry">
                    <Icon
                      className="Font18 textTertiary actionIcon"
                      icon="discussion"
                      onClick={() => setDiscussionVisible(!discussionVisible)}
                    />
                  </span>
                </Tooltip>
              )}
            {/* 导入数据权限 */}
            {canImportSwitch && (
              <Trigger
                popupVisible={importVisible}
                onPopupVisibleChange={visible => setImportVisible(visible)}
                action={['click']}
                popupAlign={{ points: ['tl', 'bl'], offset: [5, 5], overflow: { adjustX: true, adjustY: true } }}
                popup={
                  <ImportMenu
                    loadWhen={importVisible}
                    className="Relative"
                    isCharge={isDevAndOps}
                    allowAdd={allowAdd}
                    controls={controls}
                    projectId={projectId}
                    appId={appId}
                    worksheetId={worksheetId}
                    worksheetName={name}
                    viewId={viewId}
                    onMenuClick={() => setImportVisible(false)}
                  />
                }
              >
                <Tooltip
                  placement="bottom"
                  title={_l('导入')}
                  visible={importTooltipVisible}
                  onVisibleChange={visible => setImportTooltipVisible(visible)}
                >
                  <span className="actionWrap importEntry" onClick={() => setImportTooltipVisible(false)}>
                    <Icon className="Font18 textTertiary actionIcon" icon="worksheet_import" />
                  </span>
                </Tooltip>
              </Trigger>
            )}
            {/* 草稿箱入口 */}
            {canNewRecord && (
              <WorksheetDraft
                className="actionWrap"
                showFillNext={true}
                appId={appId}
                view={view}
                worksheetInfo={worksheetInfo}
                sheetSwitchPermit={lastSheetSwitchPermit}
                isCharge={isCharge}
                needCache={false}
                addNewRecord={props.addNewRecord}
                allowAdd={canNewRecord}
                setHighLightOfRows={setHighLightOfRows}
              />
            )}
            {/* 显示创建按钮 */}
            {canNewRecord && !worksheetInfo.isRequestingRelationControls && (
              /* 【文字色不能写死白，也不能用 .textWhite】底色是应用自选的主题色，
                 浅色主题下白字读不清（实测橙色 2.77:1）。--color-on-primary 由调色板
                 按主色明度决定黑白，够读就还是白。见 common/theme/palette.ts。
                 .textWhite 带 !important，留着会压过这里，所以要摘掉。 */
              <span
                style={{
                  // 【底色走实心面，不是 iconColor 原值】主色太浅时白字读不清，
                  // --color-primary-solid 会自动换成同色相的深色档；够深的一点不变。
                  backgroundColor: 'var(--color-primary-solid)',
                  color: 'var(--color-on-primary)',
                }}
                className="addRow mLeft8 overflow_ellipsis WordBreak addRecordEntry"
                onClick={() => openNewRecord({ allowShowMingoCreate: true })}
              >
                <Icon icon="plus" className="Font13 mRight5" />
                <span className="bold">{advancedSetting.btnname || entityName || _l('记录')}</span>
              </span>
            )}
          </VerticalCenter>
        )}
      </Con>
      {resumeInfo.value && !isSingleView && (
        <div style={{ padding: '5px 43px' }}>
          <span style={{ color: resumeInfo.color }}>{resumeInfo.value}</span>
          {desc && (
            <span
              className="colorPrimary pointer nowrap mLeft5"
              onClick={() => {
                setDescIsEditing(false);
                setSheetDescVisible(true);
              }}
            >
              {_l('详情')}
            </span>
          )}
        </div>
      )}
      <RightInMotion
        duration={200}
        animateOffset={480}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          height: 'auto',
          zIndex: 11,
        }}
        visible={discussionVisible}
      >
        <Discussion
          loadWhen={discussionVisible}
          title={worksheetInfo.name}
          appId={appId}
          appSectionId={groupId}
          viewId={viewId}
          projectId={projectId}
          worksheetId={worksheetId}
          discussSwitch={isOpenPermit(permitList.discussSwitch, lastSheetSwitchPermit)}
          onClose={() => setDiscussionVisible(false)}
          isWorksheetDiscuss={true}
        />
      </RightInMotion>
      <RightInMotion
        duration={200}
        animateOffset={560}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          height: 'auto',
          zIndex: 11,
        }}
        visible={statisticsVisible}
      >
        <Statistics
          loadWhen={statisticsVisible}
          worksheetId={worksheetId}
          viewId={worksheetId === viewId ? _.get(views.filter(view => view.viewId !== viewId)[0], 'viewId') : viewId}
          appId={appId}
          projectId={projectId}
          roleType={roleType}
          isCharge={isCharge}
          themeColor={_.get(appPkg, 'iconColor')}
          isLock={_.get(appPkg, 'isLock')}
          permissionType={_.get(appPkg, 'permissionType')}
          sheetSwitchPermit={lastSheetSwitchPermit}
          onClose={() => setStatisticsVisible(false)}
        />
      </RightInMotion>
    </Fragment>
  );
}

SheetHeader.propTypes = {
  appId: PropTypes.string,
  controls: PropTypes.arrayOf(PropTypes.shape({})),
  groupId: PropTypes.string,
  isCharge: PropTypes.bool,
  sheetSwitchPermit: PropTypes.arrayOf(PropTypes.shape({})),
  updateFilters: PropTypes.func,
  view: PropTypes.shape({}),
  viewId: PropTypes.string,
  worksheetInfo: PropTypes.shape({}),
};

export default connect(
  (state: RootState) => ({
    appPkg: state.appPkg,
    sheetList: state.sheetList.data,
    app: state.sheet.app,
    worksheetInfo: state.sheet.worksheetInfo,
    filters: state.sheet.filters,
    quickFilter: state.sheet.quickFilter,
    navGroupFilters: state.sheet.navGroupFilters,
    controls: state.sheet.controls,
    sheetSwitchPermit: state.sheet.sheetSwitchPermit || [],
    sheetFetchParams: state.sheet.sheetview.sheetFetchParams,
    sheetViewData: state.sheet.sheetview.sheetViewData,
    sheetViewConfig: state.sheet.sheetview.sheetViewConfig,
  }),
  dispatch =>
    bindActionCreators(
      {
        ..._.pick(sheetviewActions, [
          'setRowsEmpty',
          'addRecord',
          'setHighLightOfRows',
          'fetchRows',
          'updateRows',
          'hideRows',
          'selectRows',
          'clearHighLight',
          'setHighLight',
          'updateDefaultScrollLeft',
          'updateSheetColumnWidths',
          'changeWorksheetSheetViewSummaryType',
          'updateViewPermission',
          'getWorksheetSheetViewSummary',
          'changePageIndex',
          'updateControlOfRow',
          'refresh',
          'saveSheetLayout',
          'resetSheetLayout',
          'clearSelect',
          'changeToSelectCurrentPageFromSelectAll',
        ]),
        updateSheetList,
        updateWorksheetInfo,
        updateSheetListAppItem,
        updateFilters,
        addNewRecord,
        refreshSheet,
        deleteSheet,
        refreshWorksheetControls,
        clearChartId,
      },
      dispatch,
    ),
)(SheetHeader);
