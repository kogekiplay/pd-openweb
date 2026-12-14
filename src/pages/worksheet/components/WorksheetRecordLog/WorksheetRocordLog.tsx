import React, {
  forwardRef,
  Fragment,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSetState } from 'react-use';
import { Divider } from 'antd';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import filterXSS from 'xss';
import { Icon, LoadDiv, PreferenceTime, PullToRefreshWrapper, ScrollView, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import sheetAjax from 'src/api/worksheet';
import ArchivedList from 'src/components/ArchivedList';
import { filterOnlyShowField } from 'src/pages/widgetConfig/util';
import { browserIsMobile } from 'src/utils/common';
import type { FormControl } from 'src/utils/controlTypes';
import copy from 'src/utils/copyToClipboard';
import createLinksForMessage from 'src/utils/createLinksForMessage';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import AddCondition from '../../common/WorkSheetFilter/components/AddCondition';
import DatePickSelect from '../DatePickerSelect';
import ExportTrigger from './component/ExportTrigger';
import OperatePicker from './component/OperatePicker';
import TriggerSelect from './component/TriggerSelect';
import UserPicker from './component/UserPicker';
import WorksheetRecordLogItem from './component/WorksheetRecordLogItem';
import { EDIT_TYPE_TEXT, GET_SYSTEM_USER, SUBLIST_FILE_EDIT_TYPE } from './enum.js';
import {
  assembleListData,
  assembleNewLogListData,
  getExtendParams,
  hasHiddenControl,
  hasVisibleLogContent,
  isPublicFileDownload,
  isUser,
  renderTitleAvatar,
  renderTitleName,
  renderTitleText,
} from './util';
import './WorksheetRocordLog.less';

const reg = new RegExp('<[^<>]+>', 'g');
const PAGE_SIZE = 20;
type LogUser = { accountId: string; avatar?: string | undefined; fullname?: string | undefined };
type Archive = NonNullable<React.ComponentProps<typeof ArchivedList>['archivedItem']>;
type DateRange = { label: string; value: string[] };
type LogSelection = {
  selectUsers: LogUser[] | undefined;
  selectField: FormControl | undefined;
  selectDate: { visible: boolean; range: DateRange | undefined };
  requestType: number;
  archivedItem: Archive;
};
type LogOverrides = {
  opeartorIds?: string[] | undefined;
  filedId?: string | undefined;
  startDateTime?: string | undefined;
  endDateTime?: string | undefined;
  requestType?: number | undefined;
  archiveId?: Archive['id'];
};
type LogParams = {
  opeartorIds: string[];
  controlIds: string[];
  startDate: string | undefined;
  endDate: string | undefined;
  archiveId: Archive['id'];
  requestType: number;
};
type NewEntry = React.ComponentProps<typeof WorksheetRecordLogItem>['childData'] & {
  operatContent: { type: number };
};
type OldEntry = { id: string; templateId: string; message: string; accountId: string; accountName: string };
type LogGroup<Entry> = LogUser & { time: string; accountName: string; child: [Entry, ...Entry[]] };
type NewGroup = LogGroup<NewEntry> & {
  type: number;
  requestType?: number | undefined;
  mergedHiddenWorkflow?: boolean | undefined;
};
type LogProps = {
  controls?: FormControl[] | undefined;
  formdata?: FormControl[] | undefined;
  worksheetId?: string | (string | null)[] | null | undefined;
  rowId?: string | (string | null)[] | null | undefined;
  appId?: string | undefined;
  projectId?: string | undefined;
  roleType?: string | number | undefined;
  allowExport?: boolean | undefined;
  showFilter?: boolean | undefined;
  showOperatorFilter?: boolean | undefined;
  showRequestTypeFilter?: boolean | undefined;
  filterUniqueIds?: string[] | undefined;
  pageSize?: number | undefined;
  refreshDiscussCount?: (() => void) | undefined;
};
type LogRef = { reload?(): void; handleScroll?(): void };
type LogQuery = {
  worksheetId: LogProps['worksheetId'];
  rowId: LogProps['rowId'];
  filterUniqueIds: LogProps['filterUniqueIds'];
  pageSize: number;
  params: LogParams;
  lastMark: string | undefined;
  pending: boolean;
  canLoadOld: boolean;
  newDataEnd: boolean;
  oldLogEnd: boolean;
  nextOldPage: number;
};

const startSign = { newDataEnd: false, oldLogEnd: false, showLodOldButton: false };

function WorksheetRecordLog(props: LogProps, ref: React.ForwardedRef<LogRef>) {
  const {
    controls,
    worksheetId,
    formdata,
    showFilter = true,
    filterUniqueIds,
    appId,
    projectId,
    rowId,
    roleType,
    pageSize = PAGE_SIZE,
    allowExport: propsAllowExport,
    showOperatorFilter: propsShowOperatorFilter,
    showRequestTypeFilter: propsShowRequestTypeFilter,
  } = props;
  const [{ loading, sign, showDivider, lastMark, loadingAll, loadError }, setMark] = useSetState({
    loading: false,
    sign: startSign,
    showDivider: false,
    lastMark: undefined as string | undefined,
    loadingAll: false,
    loadError: false,
  });
  const controlsArray = useMemo(() => (controls?.length ? controls : (formdata ?? [])), [controls, formdata]);
  const [{ selectUsers, selectField, selectDate, requestType, archivedItem }, setPara] = useSetState<LogSelection>({
    selectUsers: undefined,
    selectField: undefined,
    requestType: 0,
    selectDate: { visible: false, range: undefined },
    archivedItem: {},
  });
  const [discussList, setDiscussList] = useState<LogGroup<OldEntry>[]>([]);
  const [newEditionLogs, setNewEditionLogs] = useState<NewEntry[]>([]);
  const newEditionList = useMemo<NewGroup[]>(
    () => assembleNewLogListData(newEditionLogs, controlsArray),
    [newEditionLogs, controlsArray],
  );
  const [moreList, setMoreList] = useState<string[]>([]);
  const [worksheetInfo, setWorksheetInfo] = useState<Partial<HapApi.MD.Web.Ajax.ResultModel.Worksheet.WorksheetModel>>(
    {},
  );
  const worksheetOperationLogPermission = worksheetInfo.worksheetOperationLogPermission;
  const activeQuery = useRef<LogQuery | null>(null);
  const logPermission = {
    allowExport: propsAllowExport,
    showOperatorFilter: propsShowOperatorFilter,
    showRequestTypeFilter: propsShowRequestTypeFilter,
  };
  const needWorksheetInfo = !appId || Object.values(logPermission).some(value => !_.isBoolean(value));
  const [worksheetInfoLoading, setWorksheetInfoLoading] = useState(needWorksheetInfo);
  const allowExport = _.isBoolean(logPermission.allowExport)
    ? logPermission.allowExport
    : worksheetOperationLogPermission?.allowExport;
  const showOperatorFilter = _.isBoolean(logPermission.showOperatorFilter)
    ? logPermission.showOperatorFilter
    : (worksheetOperationLogPermission?.showOperatorFilter ?? true);
  const showRequestTypeFilter = _.isBoolean(logPermission.showRequestTypeFilter)
    ? logPermission.showRequestTypeFilter
    : (worksheetOperationLogPermission?.showRequestTypeFilter ?? true);
  const isMobile = browserIsMobile();

  useEffect(() => {
    let current = true;
    setWorksheetInfo({});
    if (needWorksheetInfo && worksheetId) {
      setWorksheetInfoLoading(true);
      sheetAjax
        .getWorksheetInfo({
          worksheetId,
          getViews: true,
          getSwitchPermit: true,
          getTemplate: true,
          getRules: true,
        })
        .then(
          info => {
            if (!current) return;
            setWorksheetInfo(info);
            setWorksheetInfoLoading(false);
          },
          () => {
            if (current) setWorksheetInfoLoading(false);
          },
        );
    } else {
      setWorksheetInfoLoading(false);
    }
    return () => {
      current = false;
    };
  }, [needWorksheetInfo, worksheetId]);

  const latestLoad = useRef<(query: LogQuery) => void>(() => {});
  const loadOnScroll = useMemo(
    () =>
      _.debounce((query: LogQuery) => {
        if (activeQuery.current === query) latestLoad.current(query);
      }, 500),
    [],
  );

  function handleScroll() {
    if (activeQuery.current) loadOnScroll(activeQuery.current);
  }

  useImperativeHandle(ref, () => ({ reload: initLog, handleScroll }));

  useLayoutEffect(() => {
    initLog(false, {});
    return () => {
      activeQuery.current = null;
      loadOnScroll.cancel();
    };
  }, [worksheetId, rowId, filterUniqueIds, pageSize]);

  useLayoutEffect(() => {
    latestLoad.current = query => {
      if (!query.newDataEnd) loadNewEdition(query, query.lastMark === undefined);
      else loadLog(query);
    };
  });

  function initLog(isPullRefresh = false, archive = archivedItem) {
    const resetSelection = {
      selectUsers: undefined,
      selectField: undefined,
      selectDate: { visible: false, range: undefined },
      requestType: 0,
      archivedItem: archive,
    };
    setPara(resetSelection);
    startQuery(getParams(resetSelection), isPullRefresh);
  }

  function getParams(selection: LogSelection, overrides: LogOverrides = {}): LogParams {
    const field = 'filedId' in overrides ? overrides.filedId : selection.selectField?.controlId;
    return {
      opeartorIds:
        ('opeartorIds' in overrides ? overrides.opeartorIds : selection.selectUsers?.map(item => item.accountId)) || [],
      controlIds: field ? [field] : [],
      startDate: 'startDateTime' in overrides ? overrides.startDateTime : selection.selectDate.range?.value[0],
      endDate: 'endDateTime' in overrides ? overrides.endDateTime : selection.selectDate.range?.value[1],
      archiveId: 'archiveId' in overrides ? overrides.archiveId : selection.archivedItem.id,
      requestType: overrides.requestType ?? selection.requestType,
    };
  }

  function startQuery(params: LogParams, isPullRefresh = false) {
    loadOnScroll.cancel();
    const query: LogQuery = {
      worksheetId,
      rowId,
      filterUniqueIds,
      pageSize,
      params,
      lastMark: undefined,
      pending: false,
      canLoadOld:
        !filterUniqueIds &&
        !params.archiveId &&
        !params.opeartorIds.length &&
        !params.controlIds.length &&
        !params.startDate &&
        !params.endDate &&
        !params.requestType,
      newDataEnd: false,
      oldLogEnd: false,
      nextOldPage: 1,
    };
    activeQuery.current = query;
    setDiscussList([]);
    setNewEditionLogs([]);
    setMoreList([]);
    setMark({
      sign: startSign,
      lastMark: undefined,
      showDivider: false,
      loading: false,
      loadingAll: false,
      loadError: false,
    });
    loadNewEdition(query, true, isPullRefresh);
  }

  function loadNewEdition(query: LogQuery, firstPage: boolean, isPullRefresh = false) {
    if (query.pending || activeQuery.current !== query) return;
    query.pending = true;
    setMark({ loading: !isPullRefresh, loadingAll: firstPage && !isPullRefresh, loadError: false });
    const param = {
      worksheetId: query.worksheetId,
      pageSize: query.pageSize,
      objectType: 2,
      rowId: query.rowId,
      ...query.params,
      lastMark: query.lastMark,
    };
    const promise = query.filterUniqueIds
      ? sheetAjax.batchGetWorksheetOperationLogs({ ...param, filterUniqueIds: query.filterUniqueIds })
      : sheetAjax.getWorksheetOperationLogs(param);

    promise
      .then((res: { logs?: NewEntry[] | undefined; lastMark?: string | undefined }) => {
        if (activeQuery.current !== query) return;

        const logs = res.logs ?? [];
        const finalType = logs.at(-1)?.operatContent.type;
        query.lastMark = res.lastMark;
        query.newDataEnd = logs.length < query.pageSize || finalType === 1;
        query.pending = false;
        setNewEditionLogs(items => (firstPage ? logs : items.concat(logs)));
        setMark(current => ({
          loading: false,
          loadingAll: false,
          lastMark: res.lastMark,
          sign: {
            ...current.sign,
            newDataEnd: query.newDataEnd,
            showLodOldButton:
              query.canLoadOld &&
              !!logs.length &&
              query.newDataEnd &&
              !logs.some(log => log.operatContent.type === 1 || log.operatContent.type === 4),
          },
          showDivider: current.showDivider || (firstPage && !logs.length),
        }));
        if (firstPage && !logs.length) loadLog(query);
      })
      .catch(() => failQuery(query));
  }

  function failQuery(query: LogQuery) {
    if (activeQuery.current !== query) return;
    query.pending = false;
    setMark({ loading: false, loadingAll: false, loadError: true });
  }

  function loadLog(query: LogQuery) {
    if (activeQuery.current !== query || query.pending || !query.canLoadOld || query.oldLogEnd) return;
    query.pending = true;
    setMark({ loading: true, loadError: false });
    sheetAjax
      .getLogs({
        worksheetId: query.worksheetId,
        rowId: query.rowId,
        pageSize: query.pageSize,
        pageIndex: query.nextOldPage,
      })
      .then((data: OldEntry[]) => {
        if (activeQuery.current !== query) return;
        const groups: LogGroup<OldEntry>[] = assembleListData(data);
        query.pending = false;
        query.nextOldPage += 1;
        query.oldLogEnd = data.at(-1)?.templateId === 'addwsrow' || data.length < query.pageSize;
        setDiscussList(items => items.concat(groups));
        setMark(current => ({
          loading: false,
          loadingAll: false,
          sign: { ...current.sign, oldLogEnd: query.oldLogEnd },
        }));
      })
      .catch(() => failQuery(query));
  }

  function changeSelect(e: React.MouseEvent | undefined, selection: Partial<LogSelection>, overrides?: LogOverrides) {
    e?.stopPropagation();
    const next = { selectUsers, selectField, selectDate, requestType, archivedItem, ...selection };
    setPara(selection);
    startQuery(getParams(next, overrides));
  }

  const handleSelectThisUser = (item: LogUser) => {
    if (!showOperatorFilter) return;
    const users: Record<string, LogUser> = GET_SYSTEM_USER();
    const user = users[item.accountId] ?? { accountId: item.accountId, avatar: item.avatar, fullname: item.fullname };
    changeSelect(undefined, isUser(user) ? { selectUsers: [user] } : { selectUsers: [user], requestType: 0 });
  };

  const selectArchivedItem = (item: Archive) => {
    changeSelect(undefined, {
      archivedItem: item || {},
      selectUsers: undefined,
      selectField: undefined,
      selectDate: { visible: false, range: undefined },
      requestType: 0,
    });
  };

  const onChangeData = (data: { label: string; value?: string[] | undefined }) => {
    if (!data.value) {
      changeSelect(
        undefined,
        {
          selectDate: {
            visible: false,
            range: undefined,
          },
        },
        { startDateTime: undefined, endDateTime: undefined },
      );
      return;
    }

    changeSelect(
      undefined,
      {
        selectDate: {
          visible: false,
          range: {
            ...data,
            value: data.value.slice(0, 2),
          },
        },
      },
      {
        startDateTime: moment(data.value[0]).format('YYYY-MM-DD HH:mm:ss'),
        endDateTime: moment(data.value[1]).format('YYYY-MM-DD HH:mm:ss'),
      },
    );
  };

  const renderOldLog = () => {
    if (loadingAll || !!selectUsers || !!selectField || !!selectDate.range) return null;

    return discussList.map((item, index) => {
      return (
        <div className="worksheetRocordLogCard" key={`worksheetRocordLogCard-${item.time}-${index}`}>
          <div className="worksheetRocordLogCardTopBox">
            <div className="worksheetRocordLogCardTitle">
              <UserHead
                className="worksheetRocordLogCardTitleAvatar"
                size={20}
                user={{
                  accountId: item.accountId,
                  userHead: item.avatar,
                }}
                appId={appId}
                projectId={projectId}
                headClick={() => {}}
              />
              <span>
                {item.accountName} <span className="textTertiary">{_l('更新了 %0 个字段', item.child.length)}</span>
              </span>
            </div>
            <PreferenceTime value={item.time} className="worksheetRocordLogCardName textTertiary timeDataTip" />
          </div>
          {item.child.map(childData => {
            const message = createLinksForMessage({
              message: childData.message,
              accountId: childData.accountId,
              accountName: childData.accountName,
            });

            if (isMobile) {
              const con = message.replace(reg, '').split(' ');
              let userOrFlow = con[0] || '';
              const actTxt = con[1];

              if (childData.accountId === 'user-workflow') {
                userOrFlow = userOrFlow.slice(3);
              }

              return (
                <div
                  className="logContent"
                  key={`logContent-${childData.id}`}
                  style={{ marginTop: 10, marginBottom: 10 }}
                >
                  <span>
                    {childData.accountId === 'user-workflow' ? _l('工作流') : ''}
                    <span className="textPrimary mRight5">{userOrFlow}</span>
                    {actTxt}
                  </span>
                </div>
              );
            }

            return (
              <div
                className="logContent"
                key={`logContent-${childData.id}`}
                style={{ marginTop: 10, marginBottom: 10 }}
                dangerouslySetInnerHTML={{ __html: filterXSS(message) }}
              />
            );
          })}
        </div>
      );
    });
  };

  const renderSelectCon = () => {
    if (!showFilter) return null;
    if (worksheetInfoLoading) {
      return (
        <div className={cx('selectCon', 'selectConLoading', { hideEle: isMobile })}>
          <LoadDiv />
        </div>
      );
    }

    const featureStatus = getFeatureStatus(projectId, VersionProductType.batchDownloadFiles);
    const canExport =
      (_.isBoolean(allowExport) ? allowExport : ['2', '5', '6'].includes(String(roleType))) && featureStatus;
    const columns = filterOnlyShowField(
      _.filter(
        controlsArray,
        it =>
          !_.includes([33, 47, 30, 22, 10010, 45, 43, 25, 51, 52], it.type) &&
          !_.includes(['caid', 'ctime', 'utime', 'daid', 'rowid', 'uaid'], it.controlId),
      ),
    );

    return (
      <div className={cx('selectCon', { hideEle: isMobile })}>
        {_.isEmpty(archivedItem) && (
          <div className="leftCon">
            {showOperatorFilter && (
              <UserPicker
                projectId={projectId || worksheetInfo.projectId}
                appId={appId || worksheetInfo.appId}
                selectUsers={selectUsers}
                changeSelect={changeSelect}
                showRequestTypeFilter={showRequestTypeFilter}
              />
            )}
            {showRequestTypeFilter && selectUsers && selectUsers.length === 1 && isUser(selectUsers[0]) && (
              <OperatePicker value={requestType} onChange={value => changeSelect(undefined, { requestType: value })} />
            )}
            <AddCondition
              columns={columns}
              defaultVisible={false}
              onAdd={control => changeSelect(undefined, { selectField: control }, { filedId: control.controlId })}
              comp={() => {
                return (
                  <span className={cx({ selectLight: selectField }, 'selectField')}>
                    <Icon icon="title" />
                    <span className="selectConText breakAll">{selectField ? selectField.controlName : _l('字段')}</span>
                    <Icon icon="arrow-down" style={selectField ? {} : { display: 'inline-block' }} />
                    {selectField && (
                      <Icon
                        icon="cancel"
                        onClick={e => changeSelect(e, { selectField: undefined }, { filedId: undefined })}
                      />
                    )}
                  </span>
                );
              }}
              offset={[0, 5]}
            />
            <Trigger
              popupVisible={selectDate.visible}
              onPopupVisibleChange={visible =>
                setPara({
                  selectDate: {
                    ...selectDate,
                    visible: visible,
                  },
                })
              }
              action={['click']}
              popupAlign={{ points: ['tr', 'br'], offset: [0, 5] }}
              popup={
                <DatePickSelect
                  selectedValue={selectDate.range && selectDate.range.value}
                  timePicker
                  onChange={onChangeData}
                />
              }
            >
              <span className={`${selectDate.range ? 'selectLight' : ''} selectDate`}>
                <Icon icon="event" />
                {selectDate.range && (
                  <React.Fragment>
                    <span className="selectConText">{selectDate.range.label}</span>
                    <Icon icon="arrow-down" />
                    <Icon
                      icon="cancel"
                      onClick={e =>
                        changeSelect(
                          e,
                          {
                            selectDate: {
                              visible: selectDate.visible,
                              range: undefined,
                            },
                          },
                          { startDateTime: undefined, endDateTime: undefined },
                        )
                      }
                    />
                  </React.Fragment>
                )}
              </span>
            </Trigger>
          </div>
        )}
        <div className={cx('rightCon', { w100: !_.isEmpty(archivedItem) })}>
          <ArchivedList type={2} archivedItem={archivedItem} onChange={selectArchivedItem} />
          {_.isEmpty(archivedItem) && canExport && (
            <ExportTrigger
              worksheetId={worksheetId as string | undefined}
              rowId={rowId as string | undefined}
              projectId={projectId}
              filters={{
                opeartorIds: (selectUsers || []).map(item => item.accountId),
                controlIds: _.get(selectField, 'controlId') ? [_.get(selectField, 'controlId')] : undefined,
                startDate: _.get(selectDate, 'range.value[0]'),
                endDate: _.get(selectDate, 'range.value[1]'),
                requestType,
              }}
            />
          )}
        </div>
      </div>
    );
  };

  const renderEmpty = () => {
    if (newEditionList.length > 0 || (loading && loadingAll)) return null;

    const filterUniqueSign = !loading && filterUniqueIds && filterUniqueIds.length > 0;

    if (filterUniqueSign || (!loadingAll && (selectUsers || selectField || selectDate.range))) {
      return (
        <div
          className={cx('pBottom10 noneContent', filterUniqueSign ? 'textSecondary Font13' : 'textPlaceholder')}
          style={{ paddingTop: '120px', textAlign: 'center' }}
        >
          {filterUniqueSign ? _l('无数据或无权限查看') : _l('暂无数据')}
        </div>
      );
    }

    return null;
  };

  const renderLogCardTitle = (item: NewGroup) => {
    const content = (
      <span className="selectTriggerChildAvatar WordBreak">
        {isPublicFileDownload(item) ? (
          <span className="worksheetRocordLogCardTitleAvatar">
            <Icon icon="worksheet" className="textTertiary Font14 TxtMiddle" />
          </span>
        ) : (
          <UserHead
            className="worksheetRocordLogCardTitleAvatar"
            size={20}
            user={{
              accountId: item.accountId,
              userHead: item.avatar,
            }}
            appId={appId}
            projectId={projectId}
            headClick={() => {}}
          />
        )}

        {renderTitleName(item, isMobile)}
      </span>
    );

    return (
      <div className="worksheetRocordLogCardTitle flex w100">
        {isMobile || !showFilter || !showOperatorFilter ? (
          content
        ) : (
          <TriggerSelect text={_l('筛选此用户')} onSelect={() => handleSelectThisUser(item)}>
            {content}
          </TriggerSelect>
        )}
        {renderTitleAvatar(item, isMobile)}
        <span>
          <span className="textTertiary">{renderTitleText(item, { controls: controlsArray })}</span>
        </span>
      </div>
    );
  };

  const isFilter = () => {
    return filterUniqueIds || selectUsers || selectField || selectDate.range || archivedItem.id;
  };

  const handlePullToRefresh = () => {
    const { refreshDiscussCount } = props;

    initLog(true);
    if (refreshDiscussCount) refreshDiscussCount();
  };

  return (
    <ScrollView className="logScroll flex worksheetRecordLog" onScrollEnd={handleScroll}>
      <PullToRefreshWrapper onRefresh={handlePullToRefresh}>
        <div className={cx('logBox', { mobileLogBox: isMobile })}>
          {renderSelectCon()}
          {renderEmpty()}
          {!loadingAll &&
            newEditionList.map((item, index) => {
              const { child } = item;
              const ua = getExtendParams(child[0].operatContent.extendParams, 'user_agent');
              const isMergedHiddenWorkflow = Boolean(item.mergedHiddenWorkflow && child.length > 1);
              const hasCardVisibleContent = child.some(childData => hasVisibleLogContent(childData, controlsArray));

              return (
                <div className="worksheetRocordLogCard" key={`worksheetRocordLogCard-${item.time}-${index}`}>
                  <div
                    className={cx('worksheetRocordLogCardTopBox', {
                      mBottom0: _.includes([1, 11, 12], item.type) || !hasCardVisibleContent,
                    })}
                  >
                    {renderLogCardTitle(item)}
                    {!!ua && (
                      <Tooltip title={_l('复制创建时的UA信息')}>
                        <span
                          className="icon icon-copy textTertiary Font18 Hand hoverColorPrimary"
                          onClick={() => {
                            copy(ua);
                            alert(_l('复制成功'));
                          }}
                        />
                      </Tooltip>
                    )}
                    <PreferenceTime
                      value={item.time}
                      className="worksheetRocordLogCardName nowrap textTertiary mLeft12 timeDataTip"
                    />
                  </div>

                  {item.child.map((childData, index: number) => {
                    const showTooltips = hasHiddenControl(childData.operatContent.logData, controlsArray);
                    const updateControlCount = childData.operatContent.logData.filter(
                      l => (l.oldValue || l.oldText || '') !== '' || (l.newValue || l.newText || '') !== '',
                    ).length;
                    const editType = _.get(childData, 'operatContent.logData[0].editType');
                    const editTypeText = editType ? EDIT_TYPE_TEXT[editType] : undefined;
                    const control = SUBLIST_FILE_EDIT_TYPE.includes(editType)
                      ? controls?.find(
                          (l: FormControl) => l.controlId === _.get(childData, 'operatContent.logData[0].id'),
                        )
                      : undefined;
                    const subActionText =
                      !!editTypeText && updateControlCount === 1
                        ? editTypeText
                        : _l('更新了 %0个字段', updateControlCount);
                    const subTooltipNode = showTooltips ? (
                      <Tooltip placement="right" title={_l('部分字段无权限不可见')}>
                        <Icon icon="info_outline" className="Font14 mLeft5 recordLogHiddenInfoIcon" />
                      </Tooltip>
                    ) : null;

                    return (
                      <div
                        key={`worksheetRocordLogCardHrCon-${item.accountName}-${index}`}
                        className="worksheetRocordLogCardHrCon"
                      >
                        {!isMergedHiddenWorkflow && childData.operatContent.createTime !== item.time && (
                          <div className="worksheetRocordLogCardHrTime">
                            <span>
                              {!!updateControlCount &&
                                (control ? (
                                  <Fragment>
                                    <span className="recordLogActionSummary">{subActionText}</span>
                                    <span className="textPrimary mLeft8">{control.controlName}</span>
                                    {subTooltipNode}
                                  </Fragment>
                                ) : (
                                  <span className="recordLogActionSummary">
                                    <span>{subActionText}</span>
                                    {subTooltipNode}
                                  </span>
                                ))}
                            </span>
                            <PreferenceTime value={childData.operatContent.createTime} className="timeDataTip" />
                          </div>
                        )}
                        <WorksheetRecordLogItem
                          childData={childData}
                          recordInfo={props as React.ComponentProps<typeof WorksheetRecordLogItem>['recordInfo']}
                          extendParam={{
                            selectField: selectField,
                            moreList: moreList,
                            setMoreList: setMoreList,
                            lastMark: Boolean(lastMark),
                            showFilter: showFilter,
                          }}
                          selectFieldChange={control =>
                            changeSelect(undefined, { selectField: control }, { filedId: control.controlId })
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          {!loadingAll &&
            !isFilter() &&
            (window.platformENV.isOverseas || window.platformENV.isLocal) &&
            sign.showLodOldButton &&
            discussList.length === 0 && (
              <p className="loadOldLog">
                <span
                  onClick={() => {
                    if (activeQuery.current) loadLog(activeQuery.current);
                    setMark({
                      sign: {
                        ...sign,
                        showLodOldButton: false,
                      },
                      showDivider: true,
                    });
                  }}
                >
                  {_l('继续查看旧版日志')}
                </span>
              </p>
            )}
          {!loadingAll &&
            !isFilter() &&
            (window.platformENV.isOverseas || window.platformENV.isLocal) &&
            showDivider &&
            discussList.length > 0 && (
              <Divider className="logDivider">
                {_l('以下是旧版日志')}
                <Tooltip
                  title={
                    <span>{_l('旧版日志不支持进行筛选。因为新旧版本的升级，可能会产生一段时间重复记录的日志')}</span>
                  }
                >
                  <Icon className="Font12" icon="error1" />
                </Tooltip>
              </Divider>
            )}
          {renderOldLog()}
        </div>
        {loading && <LoadDiv className="mBottom20" />}
        {loadError && (
          <button type="button" onClick={handleScroll}>
            {_l('加载失败，点击重试')}
          </button>
        )}
      </PullToRefreshWrapper>
    </ScrollView>
  );
}

export default forwardRef(WorksheetRecordLog);
