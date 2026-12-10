import { useEffect, useRef, useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, Menu, MenuItem, Modal } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import functionWrap from 'ming-ui/components/FunctionWrap';
import worksheetAjax from 'src/api/worksheet';
import { openRecordInfo } from 'worksheet/common/recordInfo';
import RecordInfo from 'worksheet/common/recordInfo/RecordInfoWrapper';
import BaseColumnHead from 'worksheet/components/BaseColumnHead';
import WorksheetTable from 'worksheet/components/WorksheetTable';
import { RowHead } from 'worksheet/components/WorksheetTable/components/';
import { SHEET_VIEW_HIDDEN_TYPES } from 'worksheet/constants/enum';
import { SYSTEM_ENUM } from 'src/components/Form/core/config';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import { resortControlByColRow } from 'src/pages/widgetConfig/util';
import OptionalRouter from 'src/router/OptionalRouter';
import { emitter } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import { updateDraftTotalInfo } from './utils';
import WorksheetDraftOperate from './WorksheetDraftOperate';

const Con = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const Header = styled.div`
  height: 56px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 0 -24px;
  padding: 0 var(--space-4) 0 var(--space-6);
  border-bottom: 1px solid var(--color-border-secondary) !important;
  .title {
    font-size: 17px;
    font-weight: 500;
  }
  .closeBtn,
  .refreshBtn {
    cursor: pointer;
    line-height: 1em;
    font-size: 22px;
    color: var(--color-text-tertiary);
    &:hover {
      color: var(--color-primary-text);
    }
  }
`;

const Body = styled.div`
  flex: 1;
  overflow: hidden;
  margin: 0 -24px;
`;

const TotalNumWrap = styled.span`
  color: var(--color-primary);
  background-color: var(--color-primary-transparent);
  padding: 0px 6px;
  line-height: 20px;
  border-radius: var(--radius-pill);
`;

function DraftModal(props) {
  const {
    onCancel = () => {},
    appId,
    view = {},
    worksheetInfo = {},
    sheetSwitchPermit,
    isCharge,
    allowAdd,
    setHighLightOfRows = () => {},
    updateDraftTotal = () => {},
  } = props;

  const { worksheetId, projectId, rules = [], isWorksheetQuery, advancedSetting = {}, enablePayment } = worksheetInfo;
  const [selected, setSelected] = useState([]);
  const [recordInfoVisible, setRecordInfoVisible] = useState(false);
  const [activeRelateTableControlIdOfRecord, setActiveRelateTableControlIdOfRecord] = useState({});
  const [recordId, setRecordId] = useState('');
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState(props.draftData || []);
  const [disableMaskDataControls, setDisableMaskDataControls] = useState({});
  const [errorCode, setErrorCode] = useState(0);

  const controls: FormControl[] = resortControlByColRow(_.get(worksheetInfo, 'template.controls'));
  const columns = controls
    .filter(
      (item: FormControl) =>
        !_.includes(SHEET_VIEW_HIDDEN_TYPES, item.type) &&
        !_.includes(SYSTEM_ENUM, item.controlId) &&
        controlState(item, 2).visible,
    )
    .concat([
      { controlId: 'ctime', controlName: _l('创建时间'), type: 16 },
      { controlId: 'utime', controlName: _l('最近修改时间'), type: 16 },
    ])
    .map(c =>
      disableMaskDataControls[c.controlId]
        ? {
            ...c,
            advancedSetting: Object.assign({}, c.advancedSetting, {
              datamask: '0',
            }),
          }
        : c,
    );
  const recordInfoRef = useRef<RecordInfo | null>(null);
  const numberWidth = 16;

  useEffect(() => {
    loadRows();
  }, []);

  const loadRows = () => {
    setLoading(true);
    worksheetAjax
      .getFilterRows({
        appId,
        worksheetId,
        getType: 21,
        pageIndex: 1,
        pageSize: 10,
      })
      .then(res => {
        setRecords(res.data);
        setLoading(false);
        // 用接口给的 count，不是这一页的长度 —— pageSize 是 10，
        // 草稿超过 10 条时 res.data.length 会把徽标钉死在 10。
        const total = Number(_.get(res, 'count')) || res.data.length;
        updateDraftTotal(total);
        emitter.emit('UPDATE_DRAFT_TOTAL', {
          worksheetId,
          total,
        });
      })
      .catch(err => {
        setLoading(false);
        setErrorCode(err.errorCode);
      });
  };

  const renderColumnHead = ({
    className,
    style,
    control,
    isLast,
    updateSheetColumnWidths,
  }: {
    className?: string;
    [key: string]: any;
  }) => {
    const maskData =
      _.get(control, 'advancedSetting.datamask') === '1' && _.get(control, 'advancedSetting.isdecrypt') === '1';
    const isMaskDisabled = Boolean(disableMaskDataControls[control.controlId]);
    const canDecryptMask = !isMaskDisabled && maskData;

    return (
      <BaseColumnHead
        className={className}
        style={{ ...style }}
        worksheetId={worksheetId}
        control={
          isMaskDisabled
            ? {
                ...control,
                advancedSetting: Object.assign({}, control.advancedSetting, {
                  datamask: '0',
                }),
              }
            : control
        }
        showDropdown={canDecryptMask}
        isLast={isLast}
        selected={!!selected.length}
        updateSheetColumnWidths={updateSheetColumnWidths}
        onMaskClick={
          canDecryptMask
            ? () => setDisableMaskDataControls({ ...disableMaskDataControls, [control.controlId]: true })
            : undefined
        }
        renderPopup={({ closeMenu }) => (
          <Menu className="worksheetColumnHeadMenu" style={{ width: 180 }} onClickAway={closeMenu}>
            {maskData && (
              <MenuItem
                onClick={() => {
                  setDisableMaskDataControls({ ...disableMaskDataControls, [control.controlId]: true });
                }}
              >
                <Icon icon="eye_off" />
                {_l('解码')}
              </MenuItem>
            )}
          </Menu>
        )}
      />
    );
  };

  const deleteSelete = ids => {
    worksheetAjax
      .deleteWorksheetRows({
        appId,
        worksheetId,
        rowIds: ids,
        deleteType: 21,
      })
      .then(res => {
        if (res.successCount === ids.length) {
          alert(_l('删除成功'));
          const data = records.filter((it: RecordRow) => !_.includes(ids, it.rowid));
          setRecords(data);
          setSelected([]);
          updateDraftTotal(data.length);
          updateDraftTotalInfo({ worksheetId, total: data.length });
          emitter.emit('UPDATE_DRAFT_TOTAL', { worksheetId, total: data.length });
        } else {
          alert(_l('删除失败'), 2);
        }
      });
  };

  return (
    <OptionalRouter>
      <Modal
        visible
        closable={false}
        width={document.body.clientWidth * 0.9}
        type="fixed"
        bodyStyle={{ paddingTop: 0, position: 'relative' }}
        closeStyle={{ margin: 'var(--space-4)', width: '30px', height: '30px', lineHeight: '30px' }}
        onCancel={onCancel}
      >
        <Con>
          <WorksheetDraftOperate
            selected={selected}
            deleteSelete={deleteSelete}
            total={records.length}
            onCancel={() => {
              setSelected([]);
            }}
          />
          <Header>
            <div className="title">{records.length ? `${_l('草稿箱')}（${records.length}/10）` : _l('草稿箱')}</div>
            <div className="flex"></div>
            {errorCode !== 300016 && (
              <span className="refreshBtn mRight10" onClick={() => loadRows()}>
                <Icon icon="refresh1" />
              </span>
            )}
            <span className="closeBtn" onClick={onCancel}>
              <Icon icon="close" />
            </span>
          </Header>
          {errorCode === 300016 ? (
            <Con>
              <RestrictAccessStatus />
            </Con>
          ) : (
            <Body>
              <WorksheetTable
                loading={loading}
                worksheetId={worksheetId}
                appId={appId}
                lineNumberBegin={0}
                emptyIcon={<Icon icon="drafts_approval" />}
                emptyText={_l('暂无草稿')}
                noRenderEmpty={true}
                columns={columns}
                rowHeight={34}
                rowHeadWidth={88}
                selectedIds={selected}
                data={records}
                controls={controls}
                from={21}
                rules={rules}
                renderColumnHead={renderColumnHead}
                sheetSwitchPermit={sheetSwitchPermit}
                projectId={projectId}
                renderRowHead={({ className, style, rowIndex }: { className?: string; [key: string]: any }) => (
                  <RowHead
                    isDraftTable
                    className={className}
                    style={style}
                    numberWidth={numberWidth}
                    lineNumberBegin={0}
                    allowEdit={false}
                    selectedIds={selected}
                    onSelectAllWorksheet={() => {
                      setSelected(records.map((row: RecordRow) => row.rowid));
                    }}
                    onSelect={newSelected => {
                      const selectRows = [];
                      newSelected.forEach((rowId: string) => {
                        const row = _.find(records, trashRow => trashRow.rowid === rowId);

                        if (row && (row.allowedit || row.allowEdit)) {
                          selectRows.push(row);
                        }
                      });
                      setSelected(newSelected);
                    }}
                    rowIndex={rowIndex}
                    data={records}
                  />
                )}
                onCellClick={(cell, row) => {
                  if (cell.type === 29 && cell.enumDefault === 2) {
                    setActiveRelateTableControlIdOfRecord(cell.controlId);
                  }

                  setRecordId(row.rowid);
                  setRecordInfoVisible(true);
                }}
              />
            </Body>
          )}
        </Con>
        {recordInfoVisible && (
          <RecordInfo
            ref={recordInfoRef}
            enablePayment={enablePayment}
            controls={controls}
            sheetSwitchPermit={sheetSwitchPermit}
            projectId={projectId}
            showPrevNext
            needUpdateRows
            rules={rules}
            isWorksheetQuery={isWorksheetQuery}
            isCharge={isCharge}
            allowAdd={allowAdd || advancedSetting.closedrafts !== '1'}
            appId={appId}
            view={{ ...view, controls: [] }}
            from={21}
            visible={recordInfoVisible}
            worksheetInfo={worksheetInfo}
            hideRecordInfo={closeId => {
              if (!closeId || closeId === recordId) {
                setRecordInfoVisible(false);
              }
            }}
            recordId={recordId}
            activeRelateTableControlId={activeRelateTableControlIdOfRecord}
            worksheetId={worksheetId}
            rowStatus={21}
            currentSheetRows={records}
            addNewRecord={props.addNewRecord}
            setHighLightOfRows={setHighLightOfRows}
            loadRowsWhenChildTableStoreCreated={true}
            updateDraftList={(rowId: string, rowData) => {
              let data = _.clone(records);

              if (!rowData) {
                data = data.filter(it => it.rowid !== rowId);
              } else {
                const index = _.findIndex(data, it => it.rowid === rowId);
                data[index] = rowData;
              }

              updateDraftTotal(data.length);
              setRecords(data);
              emitter.emit('UPDATE_DRAFT_TOTAL', { worksheetId, total: data.length });

              if (rowId && _.get(worksheetInfo, 'advancedSetting.subafter') === '3') {
                openRecordInfo({
                  appId: appId,
                  worksheetId: worksheetId,
                  recordId: rowId,
                  viewId: _.get(worksheetInfo, 'advancedSetting.subview'),
                  isOpenNewAddedRecord: true,
                  enablePayment: worksheetInfo.enablePayment,
                });
              }
            }}
          />
        )}
      </Modal>
    </OptionalRouter>
  );
}

export const openWorkSheetDraft = props => functionWrap(DraftModal, { ...props, closeFnName: 'onCancel' });

let request = null;

function WorksheetDraft(props) {
  const {
    appId,
    view = {},
    worksheetInfo = {},
    sheetSwitchPermit,
    isCharge,
    allowAdd,
    setHighLightOfRows,
    isNewRecord,
    className = '',
  } = props;
  const { worksheetId } = worksheetInfo;
  const [total, setTotal] = useState(_.get(window, `draftTotalNumInfo[${worksheetId}]`));
  const draftEntryRef = useRef<HTMLDivElement | null>(null);

  // 获取草稿箱计数
  const loadDraftDataCount = () => {
    if (window.draftTotalNumInfo && window.draftTotalNumInfo[worksheetId]) return;

    if (request && request.abort) {
      request.abort();
    }

    // 【为什么不用 getFilterRowsTotalNum】服务端那个接口【不认 getType】，
    // 不管传不传都返回整张表的记录数。张奇看到「草稿 482、点开是空」就是这么来的
    // —— 482 是那张表的记录总数。2026-09-19 在生产上对同一张表实测：
    //   GetFilterRowsTotalNum({getType:21}) -> 27
    //   GetFilterRows({getType:21})         -> 0 条，自带的 count 字段也是 0
    //   GetFilterRows({})                   -> 总数 27
    // getFilterRows 是认的，它返回的 count 才是真草稿数。
    // pageSize 取 1：只要 count，不要行数据，省掉一整页的传输。
    request = worksheetAjax.getFilterRows;

    request({
      appId,
      worksheetId,
      getType: 21,
      pageIndex: 1,
      pageSize: 1,
    }).then(res => {
      const total = Number(_.get(res, 'count')) || 0;

      if (isNewRecord && !total) {
        $(draftEntryRef.current).parent().remove();
      }

      updateDraftTotalInfo({ worksheetId, total });
      setTotal(total);
    });
  };

  useEffect(() => {
    loadDraftDataCount();
  }, []);

  const updateTotal = (obj: Record<string, any> = {}) => {
    if (worksheetId === obj.worksheetId) {
      setTotal(obj.total);
    }
  };

  useEffect(() => {
    emitter.addListener('UPDATE_DRAFT_TOTAL', updateTotal);

    return () => {
      emitter.removeListener('UPDATE_DRAFT_TOTAL', updateTotal);
    };
  }, []);

  // v11.1变更: 草稿箱入口不受存草稿开关限制（有草稿记录就显示草稿箱列表入口）
  if ((isNewRecord && !total) || (_.get(worksheetInfo, 'advancedSetting.closedrafts') === '1' && !Number(total))) {
    return <div ref={draftEntryRef}></div>;
  }

  return (
    <Tooltip placement="bottom" title={_l('草稿箱')}>
      <span
        className={`Relative Hand draftEntry inlineFlex alignItemsCenter ${className}`}
        onClick={() => {
          openWorkSheetDraft({
            view,
            appId,
            worksheetInfo,
            sheetSwitchPermit,
            isCharge,
            allowAdd,
            addNewRecord: props.addNewRecord,
            setHighLightOfRows,
            updateDraftTotal: total => {
              setTotal(total);
              updateDraftTotalInfo({ worksheetId, total });
            },
          });
        }}
      >
        <Icon icon="drafts_approval" className="Font18 textTertiary" />
        {total ? <TotalNumWrap className="mLeft5 Font13">{total}</TotalNumWrap> : ''}
      </span>
    </Tooltip>
  );
}

export default WorksheetDraft;
