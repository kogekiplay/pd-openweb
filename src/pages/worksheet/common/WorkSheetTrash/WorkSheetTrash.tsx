import { useEffect, useReducer, useRef, useState } from 'react';
import update from 'immutability-helper';
import _ from 'lodash';
import { arrayOf, bool, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Checkbox, Dialog, Modal, VerifyPasswordConfirm } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import WorksheetTable from 'worksheet/components/WorksheetTable';
import { RowHead } from 'worksheet/components/WorksheetTable/components/';
import { SHEET_VIEW_HIDDEN_TYPES } from 'worksheet/constants/enum';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import type { ReduxAction } from 'src/redux/types';
import OptionalRouter from 'src/router/OptionalRouter';
import { controlState } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import Header from './Header';
import TrashBatchOperate from './TrashBatchOperate';
import ColumnHead from './TrashColumnHead';

const Con = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const Body = styled.div`
  flex: 1;
  overflow: hidden;
  margin: 0 -24px;
`;

const SearchIcon = styled.div`
  width: 130px;
  height: 130px;
  background-color: var(--color-background-secondary);
  display: inline-block;
  border-radius: 50%;
  text-align: center;
  line-height: 130px;
  font-size: 80px;
  color: var(--color-text-placeholder);
  margin-bottom: var(--space-3);
`;

const trashReducer = (state, action: ReduxAction) => {
  switch (action.type) {
    case 'UPDATE_RECORDS':
      return update(state, { $merge: _.omit(action, ['type']) });
    case 'DELETE_RECORD':
      return update(state, {
        records: { $apply: records => records.filter((r: RecordRow) => !_.includes(action.ids, r.rowid)) },
        count: { $set: state.count - action.ids.length },
      });
    case 'UPDATE_LOADING':
      return update(state, { loading: { $set: action.loading } });
    case 'CLEAR':
      return { loading: false };
    case 'UPDATE_ERROR_CODE':
      return update(state, { errorCode: { $set: action.errorCode } });
    default:
      return state;
  }
};

const PAGE_SIZE = 50;

const createActions = dispatch => ({
  loadRows: ({
    appId,
    worksheetId,
    searchType = 1,
    pageIndex,
    pageSize,
    searchText,
    sortControls = [],
    filterControls = [],
  }) => {
    if (sortControls.filter(_.identity).length === 0) {
      sortControls = [
        {
          controlId: 'dtime',
          datatype: 16,
          isAsc: false,
        },
      ];
    }

    dispatch({
      type: 'UPDATE_LOADING',
      loading: true,
    });
    worksheetAjax
      .getFilterRows({
        appId,
        worksheetId,
        searchType,
        pageSize: pageSize,
        pageIndex,
        keyWords: searchText,
        status: 9,
        sortControls: sortControls.filter(_.identity),
        filterControls,
      })
      .then(data => {
        dispatch({
          type: 'UPDATE_RECORDS',
          records: data.data,
          count: data.count,
          pageIndex,
          pageSize,
          filterControls,
          searchText,
          loading: false,
        });
      })
      .catch(err => {
        dispatch({ type: 'UPDATE_LOADING', loading: false });
        if (err.errorCode === 300016) {
          dispatch({ type: 'UPDATE_ERROR_CODE', errorCode: err.errorCode });
        }
      });
  },
  deleteRecord: ids => {
    dispatch({
      type: 'DELETE_RECORD',
      ids,
    });
  },
  clear: ({ appId, worksheetId }: { appId?: string; worksheetId?: string; [key: string]: any }) => {
    worksheetAjax
      .removeWorksheetRows({
        appId,
        worksheetId,
      })
      .then(() => {
        dispatch({
          type: 'CLEAR',
        });
        alert(_l('已清空回收站'));
      });
  },
});

export default function WorkSheetTrash(props) {
  const {
    isCharge,
    projectId,
    appId,
    viewId,
    worksheetId,
    controls = [],
    worksheetInfo = {},
    reloadWorksheet = () => {},
    onCancel = () => {},
  }: { controls: FormControl[]; [key: string]: any } = props;
  const headerRef = useRef<any>(undefined);
  const needRestoreRelation = useRef(true);
  const [isAll, setIsAll] = useState(false);
  const [selected, setSelected] = useState([]);
  const [selectRows, setSelectRows] = useState<RecordRow[]>([]);
  // 排序状态：未排序时为 undefined，排序后是 { 字段, 升序? }
  const [sortControl, setSortControl] = useState<{ controlId?: string; isAsc?: boolean } | undefined>();
  const [disableMaskDataControls, setDisableMaskDataControls] = useState({});
  const [state, dispatch] = useReducer(trashReducer, { records: [] });
  const {
    loading = true,
    count = 0,
    pageIndex = 1,
    pageSize = PAGE_SIZE,
    records = [],
    filterControls,
    searchText = '',
    errorCode,
  }: { records: RecordRow[]; [key: string]: any } = state;
  const lineNumberBegin = (pageIndex - 1) * pageSize;
  const hasAuthRows = selectRows.filter(item => item.allowedit || item.allowEdit);
  const hasAuthRowIds = hasAuthRows.map(item => item.rowid);
  const actions = createActions(dispatch);
  const controlsForShow = controls
    .filter(
      (column: FormControl) =>
        !_.includes(SHEET_VIEW_HIDDEN_TYPES, column.type) &&
        !_.includes(['utime', 'uaid'], column.controlId) &&
        controlState(column).visible,
    )
    .map(c =>
      disableMaskDataControls[c.controlId]
        ? {
            ...c,
            advancedSetting: Object.assign({}, c.advancedSetting, {
              datamask: '0',
            }),
          }
        : c,
    )
    .concat([
      {
        controlId: 'dtime',
        controlName: _l('删除时间'),
        type: 16,
      },
      {
        controlId: 'daid',
        controlName: _l('删除者'),
        type: 26,
      },
    ]);

  function loadRows(args) {
    actions.loadRows(
      Object.assign({}, { appId, worksheetId, pageIndex, pageSize, sortControls: [sortControl], filterControls }, args),
    );
  }

  useEffect(() => {
    loadRows({ appId, worksheetId, pageIndex, sortControls: [sortControl] });
  }, []);
  return (
    <OptionalRouter>
      <Modal
        visible
        closable={false}
        width={document.body.clientWidth * 0.9}
        type="fixed"
        bodyStyle={{ paddingTop: 0, position: 'relative' }}
        closeStyle={{ margin: 'var(--space-4)', width: '30px', height: '30px', lineHeight: '30px' }}
      >
        <Con>
          <TrashBatchOperate
            isCharge={isCharge}
            isAll={isAll}
            selectedLength={isAll ? count - selected.length : selected.length}
            totalLength={records.length}
            entityName={worksheetInfo.entityName}
            onRestore={limit => {
              const restoreRowIds = hasAuthRowIds.slice(0, limit);
              if (!isAll && restoreRowIds.length === 0) {
                alert(_l('无权限恢复选择的记录'), 3);
                setSelected([]);
                setSelectRows([]);
              } else {
                const restore = () => {
                  const args = {
                    appId,
                    worksheetId,
                    rowIds: restoreRowIds,
                  };

                  if (isAll) {
                    delete args.rowIds;
                    args.isAll = true;
                    args.excludeRowIds = hasAuthRowIds;
                    args.filterControls = filterControls;
                    args.keyWords = searchText;
                  }

                  args.restoreRelation = !!needRestoreRelation.current;
                  return worksheetAjax
                    .restoreWorksheetRows(args)
                    .then(res => {
                      if (!res.isSuccess) {
                        alert(_l('恢复失败'), 3);
                        return;
                      }

                      setIsAll(false);
                      setSelected([]);
                      setSelectRows([]);
                      if (res.successCount === (isAll ? count - selected.length : selected.length)) {
                        alert(_l('恢复成功'));
                      } else {
                        alert(_l('已恢复 %0 条记录', res.successCount));
                      }
                      if (!isAll && res.successCount === restoreRowIds.length) {
                        actions.deleteRecord(restoreRowIds);
                      }
                      reloadWorksheet();

                      setTimeout(
                        () => {
                          loadRows({ pageIndex: 1 });
                        },
                        isAll ? 1000 : 0,
                      );
                    })
                    .catch(() => alert(_l('恢复失败'), 3));
                };

                if (controls.find((c: FormControl) => c.type === 29)) {
                  Dialog.confirm({
                    title: _l('恢复记录'),
                    description: (
                      <Checkbox
                        defaultChecked={!!needRestoreRelation.current}
                        text={_l('恢复记录同时恢复关联关系')}
                        onClick={(checked: boolean) => {
                          needRestoreRelation.current = checked;
                        }}
                      />
                    ),
                    onOk: restore,
                  });
                } else {
                  restore();
                }
              }
            }}
            onCancel={() => {
              setIsAll(false);
              setSelected([]);
              setSelectRows([]);
            }}
            onHardDelete={() => {
              VerifyPasswordConfirm.confirm({
                title: (
                  <div
                    className="Bold"
                    style={{ color: 'var(--color-error-text)', display: 'flex', alignItems: 'center' }}
                  >
                    <Icon icon="error" className="error" style={{ fontSize: '28px', marginRight: '8px' }} />
                    {_l('彻底删除%0', worksheetInfo.entityName)}
                  </div>
                ),
                description: <div className="Font14 textSecondary">{_l('删除后无法恢复(物理删除)，请谨慎操作！')}</div>,
                confirmType: 'danger',
                allowNoVerify: false,
                isRequired: false,
                closeImageValidation: false,
                onOk: () => {
                  if (!isAll && hasAuthRowIds.length === 0) {
                    alert(_l('无权限删除选择的记录'), 3);
                    setSelected([]);
                  } else {
                    const args = {
                      worksheetId,
                      appId,
                      rowIds: hasAuthRowIds,
                    };

                    if (isAll) {
                      delete args.rowIds;
                      args.isAll = true;
                      args.excludeRowIds = hasAuthRowIds;
                      args.filterControls = filterControls;
                      args.keyWords = searchText;
                    }

                    worksheetAjax.removeWorksheetRows(args).then(() => {
                      if (selectRows.length === selected.length || isAll) {
                        alert(_l('删除成功'));
                      } else {
                        alert(_l('删除成功，无编辑权限的记录无法删除'));
                      }

                      setIsAll(false);
                      setSelected([]);
                      reloadWorksheet();
                      if (isAll) {
                        setTimeout(() => {
                          loadRows({ pageIndex: 1 });
                        }, 1000);
                        return;
                      }

                      actions.deleteRecord(hasAuthRowIds);
                    });
                  }
                },
              });
            }}
          />
          <Header
            ref={headerRef}
            entityName={worksheetInfo.entityName}
            title={`${_l('回收站')}（${worksheetInfo.name}）`}
            isCharge={isCharge}
            projectId={projectId}
            appId={appId}
            viewId={viewId}
            worksheetId={worksheetId}
            controls={controlsForShow}
            searchText={searchText}
            pageSize={pageSize}
            pageIndex={pageIndex}
            count={count}
            errorCode={errorCode}
            onCancel={onCancel}
            loadRows={loadRows}
            onClear={() => actions.clear({ worksheetId, appId })}
            onSearch={(keywords: string) => loadRows({ pageIndex: 1, searchText: keywords })}
            onReload={() => loadRows({ pageIndex: 1, searchText: '' })}
            changePageSize={newPageSize => loadRows({ pageSize: newPageSize, pageIndex: 1 })}
            changePageIndex={newPageIndex => loadRows({ pageIndex: newPageIndex })}
          />
          {errorCode === 300016 ? (
            <RestrictAccessStatus />
          ) : (
            <Body>
              <WorksheetTable
                isTrash
                appId={appId}
                loading={loading}
                viewId={viewId}
                projectId={projectId}
                noRenderEmpty={!searchText}
                lineNumberBegin={lineNumberBegin}
                columns={controlsForShow}
                rowHeight={34}
                selectedIds={selected}
                data={records}
                renderColumnHead={({ control, ...rest }) => (
                  <ColumnHead
                    {...rest}
                    control={
                      disableMaskDataControls[control.controlId]
                        ? {
                            ...control,
                            advancedSetting: Object.assign({}, control.advancedSetting, {
                              datamask: '0',
                            }),
                          }
                        : control
                    }
                    worksheetId={worksheetId}
                    type="trash"
                    selected={!!selected.length}
                    isAsc={control.controlId === (sortControl || {}).controlId ? (sortControl || {}).isAsc : undefined}
                    changeSort={newIsAsc => {
                      const newSortControl = _.isUndefined(newIsAsc)
                        ? {}
                        : {
                            controlId: control.controlId,
                            isAsc: newIsAsc,
                          };
                      setSortControl(newSortControl);
                      loadRows({
                        sortControls: _.isUndefined(newIsAsc)
                          ? []
                          : [
                              {
                                datatype: control.type,
                                ...newSortControl,
                              },
                            ],
                      });
                    }}
                    onShowFullValue={() => {
                      setDisableMaskDataControls({ ...disableMaskDataControls, [control.controlId]: true });
                    }}
                  />
                )}
                renderRowHead={({ className, style, rowIndex }: { className?: string; [key: string]: any }) => (
                  <RowHead
                    isTrash
                    canSelectAll
                    className={className}
                    style={{ ...style, width: String(lineNumberBegin + rowIndex).length * 8 + 64 }}
                    lineNumberBegin={lineNumberBegin}
                    allWorksheetIsSelected={isAll}
                    selectedIds={selected}
                    onSelectAllWorksheet={() => {
                      setIsAll(!isAll);
                      setSelected([]);
                      setSelectRows([]);
                    }}
                    onSelect={newSelected => {
                      let newSelectRows: RecordRow[] = [];

                      if (isAll) {
                        newSelected.forEach(() => {
                          newSelectRows = records.filter((r: RecordRow) => _.find(newSelected, id => r.rowid !== id));
                          newSelected = newSelectRows.map(r => r.rowid);
                        });
                        setIsAll(false);
                      } else {
                        newSelected.forEach((rowId: string) => {
                          const row = _.find(records, trashRow => trashRow.rowid === rowId);

                          if (row && (row.allowedit || row.allowEdit)) {
                            newSelectRows.push(row);
                          }
                        });
                        setIsAll(false);
                      }

                      setSelected(newSelected);
                      setSelectRows(newSelectRows);
                    }}
                    onReverseSelect={() => {
                      if (isAll) {
                        setIsAll(false);
                        setSelected([]);
                        setSelectRows([]);
                      } else {
                        const newSelectedRows = records
                          .filter((r: RecordRow) => !_.find(selected, selectedRowId => selectedRowId === r.rowid))
                          .filter(_.identity);
                        setSelectRows(newSelectedRows);
                        setSelected(newSelectedRows.map(r => r.rowid));
                      }
                    }}
                    rowIndex={rowIndex}
                    data={records}
                  />
                )}
                emptyIcon={
                  <SearchIcon>
                    <Icon icon="search" />
                  </SearchIcon>
                }
                emptyText={_l('没有搜索结果')}
              />
            </Body>
          )}
        </Con>
      </Modal>
    </OptionalRouter>
  );
}

WorkSheetTrash.propTypes = {
  isCharge: bool,
  projectId: string,
  appId: string,
  viewId: string,
  worksheetId: string,
  controls: arrayOf(shape({})),
  worksheetInfo: shape({}),
  reloadWorksheet: func,
  onCancel: func,
};
