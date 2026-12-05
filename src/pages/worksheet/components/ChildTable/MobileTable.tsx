import { Fragment, useEffect, useRef, useState } from 'react';
import { ActionSheet, Button } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import CellControl from 'worksheet/components/CellControls';
import CustomFields from 'src/components/Form';
import type { FormConditionRule } from 'src/components/Form/core/formUtils/types';
import { updateRulesData } from 'src/components/Form/core/formUtils/updateRulesData';
import type { MasterData } from 'src/components/Form/core/types';
import type { EntranceRef } from 'src/components/Form/store/entranceTypes';
import { getAdvanceSetting } from 'src/utils/control';
import { isRelateRecordTableControl } from 'src/utils/control';
import type { ControlValue, FormControl, RecordRow } from 'src/utils/controlTypes';
import type { CellErrors, FieldStoreMasterData } from 'src/utils/subListStoreTypes';

interface MobileTableProps {
  onOpen: (index: number) => void;
  controls: FormControl[];
  rows: RecordRow[];
  isEdit?: boolean | undefined;
  allowcancel?: boolean | undefined;
  allowadd?: boolean | undefined;
  disabled?: boolean | undefined;
  sheetSwitchPermit?: HapApi.MD.Entity.Worksheet.SwitchPermitModel[] | undefined;
  onDelete: (rowid: string) => void;
  showNumber?: boolean | undefined;
  masterData?: MasterData | FieldStoreMasterData | (() => MasterData | FieldStoreMasterData) | undefined;
  h5showtype?: string | undefined;
  h5abstractids?: string[] | undefined;
  appId?: string | undefined;
  worksheetId?: string | undefined;
  rules?: FormConditionRule[] | undefined;
  cellErrors: CellErrors;
  projectId?: string | undefined;
  controlPermission: { editable: boolean };
  allowedit?: boolean | undefined;
  isAddRowByLine?: boolean | undefined;
  from?: number | undefined;
  isDraft?: boolean | undefined;
  useUserPermission?: boolean | undefined;
  recordId?: string | undefined;
  onSave: (row: RecordRow, updatedControlIds?: string[]) => void;
  getMasterFormData?: () => FormControl[];
  submitChildTableCheckData: () => void;
  updateIsAddByLine: (value: boolean) => void;
}

const MobileTableContent = styled.div`
  .mobileTableHeader {
    background-color: var(--color-background-secondary);
  }
  .tableIndex {
    width: 36px !important;
    display: flex;
    align-items: center;
    justify-content: center;
    .action {
      min-width: 32px;
      height: 36px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-1);
    }
    .icon-trash {
      margin-left: 0;
    }
  }
  .mobileTableItem {
    width: 0;
    padding: var(--space-2) 0 var(--space-2) 6px;
    min-height: 36px;
    .editableCellCon {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      vertical-align: top;
    }
  }
  .mobileTableRow {
    border-bottom: 1px solid var(--color-border-secondary);
    &:nth-child(even) {
      background-color: var(--color-background-tertiary);
    }
  }
  .showAll {
    color: var(--color-primary-text);
    padding: 10px 0;
    justify-content: center;
  }
  .icon-arrow-right-tip {
    width: 15px;
    text-align: center;
  }
`;

const FlattenContent = styled.div`
  .childTableErrorMessage {
    color: var(--color-error-text);
  }
  .rowHeader {
    height: 36px;
    line-height: 36px;
    display: flex;
    align-items: center;
    background-color: var(--color-background-secondary);
    padding-left: 10px;
    border-radius: var(--radius-sm);
    &.expandHeader {
      background-color: var(--color-primary-10);
    }
    .delete,
    .edit {
      width: 38px;
      text-align: center;
    }
    .delete {
      color: var(--color-error-text);
    }
    .edit {
      color: var(--color-primary-text);
    }
  }
  .mobileChildTableFlatForm {
    &.customFieldsContainer {
      padding: 0 !important;
    }
    &.packUp {
      .customFormItem {
        padding: 0 var(--space-3) !important;
      }
      .customFormLine {
        height: 0px;
      }
    }
  }
  .showAll {
    color: var(--color-primary-text);
    padding: 10px 0;
    justify-content: center;
  }
`;

export default function MobileTable(props: MobileTableProps) {
  const {
    onOpen,
    controls,
    rows,
    isEdit,
    allowcancel,
    disabled,
    sheetSwitchPermit,
    onDelete,
    showNumber,
    masterData,
    h5showtype,
    h5abstractids = [],
    appId,
    worksheetId,
    rules,
    cellErrors,
    projectId,
    controlPermission,
    allowedit,
    isAddRowByLine,
    from,
    isDraft,
    useUserPermission,
    recordId,
    onSave = () => {},
    submitChildTableCheckData = () => {},
    updateIsAddByLine = () => {},
  } = props;

  const defaultMaxLength = 10;
  const [maxShowLength, setMaxShowLength] = useState(defaultMaxLength);
  const [expandRowIndex, setExpandRowIndex] = useState<number | undefined>();
  const [random, setRandom] = useState(Date.now());
  const customWidgetRefs = useRef<Array<EntranceRef | null>>([]);

  const showRows = isEdit ? rows : rows.slice(0, maxShowLength);
  const showControls =
    _.isEmpty(h5abstractids) || _.isEmpty(controls.filter((v: FormControl) => _.includes(h5abstractids, v.controlId)))
      ? controls.slice(0, 3)
      : controls.filter((v: FormControl) => _.includes(h5abstractids, v.controlId));

  const isShowAll = maxShowLength === rows.length;
  let deleteConformAction: ReturnType<typeof ActionSheet.show> | null = null;

  let timer: number | null = null;

  // 删除记录
  const deleteRecord = (rowid: string) => {
    deleteConformAction = ActionSheet.show({
      popupClassName: 'md-adm-actionSheet',
      actions: [],
      extra: (
        <div className="flexColumn w100">
          <div className="bold textPrimary Font17 pTop10">{_l('确定删除此记录 ?')}</div>
          <div className="valignWrapper flexRow confirm mTop24">
            <Button
              className="flex mRight6 bold textSecondary flex ellipsis Font13"
              onClick={() => deleteConformAction?.close()}
            >
              {_l('取消')}
            </Button>
            <Button
              className="flex mLeft6 bold flex ellipsis Font13"
              color="danger"
              onClick={() => {
                deleteConformAction?.close();
                onDelete(rowid);
              }}
            >
              {_l('确定')}
            </Button>
          </div>
        </div>
      ),
    });
  };

  // 展示全部
  const showAll = () => {
    return (
      !isEdit &&
      rows.length > defaultMaxLength && (
        <div
          className="flexRow valignWrapper showAll"
          onClick={() => {
            setMaxShowLength(isShowAll ? defaultMaxLength : rows.length);
          }}
        >
          <span>{isShowAll ? _l('收起') : _l('查看全部')}</span>
          <Icon className="mLeft5" icon={isShowAll ? 'arrow-up' : 'arrow-down'} />
        </div>
      )
    );
  };

  // 编辑平铺记录
  const handleChangeFlattenRow = (
    data: FormControl[],
    _ids: string[],
    item: RecordRow,
    customWidgetRef: EntranceRef | null | undefined,
  ) => {
    if (!customWidgetRef) return;
    const dataFormat = customWidgetRef.dataFormat;
    if (!dataFormat) return;
    const updateControlIds = dataFormat.getUpdateControlIds();
    const row = data.reduce<Record<string, unknown>>((result, field) => {
      if (field.controlId) result[field.controlId] = field.value;
      return result;
    }, {});

    onSave({ ...item, ...row, empty: false }, updateControlIds);
  };

  useEffect(() => {
    setRandom(Date.now());
  }, [isEdit]);

  useEffect(() => {
    if (h5showtype !== '2' || !isAddRowByLine) return;
    // 【已知 bug，先不动行为】useState 的 setter 只收一个参数，isAddRowByLine 从来没传进去过
    setExpandRowIndex(rows.length - 1);
  }, [rows]);

  // 记录为空
  const showEmpty = () =>
    !isEdit && _.isEmpty(rows) && <div className="textTertiary mTop15 mLeft15 bold">{_l('暂无记录')}</div>;

  // 平铺
  if (h5showtype === '2') {
    return (
      <FlattenContent>
        {showRows.map((item, index) => {
          const rowid = item.rowid ?? '';
          const isExpand = expandRowIndex === index;
          const ignoreLock = /^(temp|default|empty)/.test(rowid);

          return (
            <div key={rowid}>
              <div
                className={cx('rowHeader flexRow LineHeight40 pRight6 alignItemsCenter', {
                  expandHeader: isExpand,
                })}
              >
                <i
                  className={`icon ${
                    expandRowIndex === index ? 'icon-unfold_less' : 'icon-unfold_more'
                  } LineHeight40 mRight10 Font17`}
                  onClick={() => {
                    setRandom(Date.now());
                    setExpandRowIndex(!isExpand ? index : undefined);
                    updateIsAddByLine(false);
                  }}
                />
                <div
                  className="flex bold Font15"
                  onClick={() => {
                    setRandom(Date.now());
                    setExpandRowIndex(!isExpand ? index : undefined);
                    updateIsAddByLine(false);
                  }}
                >
                  {showNumber ? index + 1 : ''}
                </div>
                {!disabled && (
                  <Fragment>
                    {(allowcancel || /^temp/.test(rowid)) && (
                      <div className="delete pTop3" onClick={() => deleteRecord(rowid)}>
                        <i className="icon icon-trash Red Font18" />
                      </div>
                    )}
                  </Fragment>
                )}
              </div>
              <CustomFields
                className={cx('mobileChildTableFlatForm', { packUp: !isExpand })}
                from={/^temp/.test(rowid) ? 2 : from}
                flag={random}
                disabledFunctions={isEdit ? ['controlRefresh'] : []}
                ignoreLock={ignoreLock}
                isDraft={isDraft}
                ref={el => {
                  customWidgetRefs.current[index] = el;
                }}
                recordId={rowid}
                data={(expandRowIndex === index ? controls : showControls).map(c => ({
                  ...c,
                  value: c.controlId ? item[c.controlId] : undefined,
                  ignoreDisabled: c.type === 36 && controlPermission.editable,
                  fieldPermission: isRelateRecordTableControl(c) ? '000' : c.fieldPermission,
                  controlPermissions: isRelateRecordTableControl(c) ? '000' : c.controlPermissions,
                  isSubList: true,
                }))}
                widgetStyle={isEdit && isExpand ? {} : { titlelayout_app: '2', titlewidth_app: '80' }}
                disabled={!(isEdit && isExpand) || (!/^temp/.test(rowid) && !allowedit)}
                disabledChildTableCheck={!/^temp/.test(rowid) && !allowedit}
                appId={appId}
                worksheetId={worksheetId}
                sheetSwitchPermit={sheetSwitchPermit}
                rules={rules}
                projectId={projectId}
                masterData={masterData}
                onChange={(data: FormControl[], ids: string[]) => {
                  handleChangeFlattenRow(data, ids, item, customWidgetRefs.current[index]);

                  if (isEdit) return;

                  if (timer !== null) window.clearTimeout(timer);
                  timer = window.setTimeout(() => {
                    submitChildTableCheckData();
                  }, 500);
                }}
              />
            </div>
          );
        })}
        {showEmpty()}
        {showAll()}
      </FlattenContent>
    );
  }

  // 列表
  return (
    <MobileTableContent>
      <div className="mobileTableHeader flexRow valignWrapper">
        {!_.isEmpty(showRows) && <div className="mobileTableItem tableIndex"></div>}
        {showControls.map((c, cIndex) => (
          <div
            key={cIndex}
            className={cx('mobileTableItem flex Font13 breakAll', { mRight30: cIndex === showControls.length - 1 })}
          >
            {c.controlName}
          </div>
        ))}
      </div>
      {showRows.map((row, i) => {
        const allowDelete =
          /^temp/.test(row.rowid ?? '') ||
          (allowcancel && (useUserPermission && !!recordId ? row['allowdelete'] === true : true));

        return (
          <div className="mobileTableRow flexRow valignWrapper Font12" key={i}>
            <div className="mobileTableItem tableIndex">
              {isEdit && !disabled && allowDelete && showNumber ? (
                <div
                  className="action"
                  onClick={e => {
                    e.stopPropagation();
                    deleteRecord(row.rowid ?? '');
                  }}
                >
                  <i className="icon icon-trash Font16 Red"></i>
                  <span
                    className={cx({ Red: _.some(controls, v => cellErrors[(row.rowid ?? '') + '-' + v.controlId]) })}
                  >
                    {i + 1}
                  </span>
                </div>
              ) : isEdit && !disabled && allowDelete ? (
                <div
                  className="action"
                  onClick={e => {
                    e.stopPropagation();
                    deleteRecord(row.rowid ?? '');
                  }}
                >
                  <i className="icon icon-trash Font16 Red"></i>
                </div>
              ) : showNumber ? (
                i + 1
              ) : (
                ''
              )}
            </div>
            {showControls.map((c, cIndex) => {
              const tableFormData = updateRulesData({
                rules,
                recordId: row.rowid,
                data: controls.map((v: FormControl) => ({ ...v, value: v.controlId ? row[v.controlId] : undefined })),
              });

              const currentCell = _.find(tableFormData, v => v.controlId === c.controlId);
              c = { ...c, fieldPermission: currentCell?.fieldPermission || c.fieldPermission || '111' };
              const controlId = c.controlId ?? '';

              const visible =
                (c.fieldPermission || '111')[0] === '1' &&
                (c.fieldPermission || '111')[2] === '1' &&
                (c.controlPermissions || '111')[2] === '1';

              if (!visible) {
                return (
                  <div
                    key={cIndex}
                    className="mobileTableItem flex"
                    onClick={() => {
                      onOpen(i);
                    }}
                  ></div>
                );
              }

              return (
                <div
                  key={cIndex}
                  className="mobileTableItem flex"
                  onClick={() => {
                    onOpen(i);
                  }}
                >
                  <CellControl
                    isMobileTable
                    className="cell flex ellipsis"
                    sheetSwitchPermit={sheetSwitchPermit}
                    cell={{
                      ...c,
                      value: row[controlId],
                      advancedSetting: c.type === 36 ? { ...getAdvanceSetting(c), showtype: '0' } : c.advancedSetting,
                    }}
                    row={row}
                    rowHeight={30}
                    from={4}
                    mode="mobileSub"
                    masterData={masterData}
                    rowFormData={() =>
                      controls.map((c: FormControl) =>
                        Object.assign({}, c, { value: c.controlId ? row[c.controlId] : undefined }),
                      )
                    }
                    projectId={projectId}
                    worksheetId={worksheetId}
                    canedit={c.type === 36 && controlPermission.editable}
                    updateCell={({ value }: { value: ControlValue }) => {
                      if (c.type !== 36) return;

                      onSave({ ...row, [controlId]: value }, [controlId]);

                      if (isEdit) return;
                      if (timer !== null) window.clearTimeout(timer);
                      timer = window.setTimeout(() => {
                        submitChildTableCheckData();
                      }, 500);
                    }}
                  />
                </div>
              );
            })}

            <div className="flexRow valignWrapper">
              <Icon className="textTertiary" icon="arrow-right-tip" />
            </div>
          </div>
        );
      })}
      {showEmpty()}
      {showAll()}
    </MobileTableContent>
  );
}

MobileTable.propTypes = {
  onOpen: PropTypes.func,
  controls: PropTypes.arrayOf(PropTypes.shape({})),
  rows: PropTypes.arrayOf(PropTypes.shape({})),
  isEdit: PropTypes.bool,
};
