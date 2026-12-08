import { Fragment, useEffect, useRef } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _, { includes } from 'lodash';
import { arrayOf, bool, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { FixedTable, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import autoSize from 'ming-ui/components/AutoSize';
import type { FixedTableCellProps, FixedTableHandle } from 'ming-ui/components/FixedTable';
import SelectControls from 'worksheet/common/WorkSheetFilter/components/SelectControls';
import { WIDGETS_TO_API_TYPE_ENUM } from 'src/pages/widgetConfig/config/widget';
import { getIconByType } from 'src/pages/widgetConfig/util';
import type { FormControl } from 'src/utils/controlTypes';
import { getIndex } from '../WorksheetTable/components/Cell';

const StyledFixedTable = styled(FixedTable)`
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-secondary);
  overflow: hidden;
  .cell {
    line-height: 20px;
    background-color: var(--color-background-primary);
    border: 1px solid var(--color-overlay-ink-9) !important;
    border-left: none !important;
    border-top: none !important;
    padding: 7px var(--space-2);
    overflow: hidden;
    &.oddRow {
      background-color: var(--color-background-secondary);
    }
  }
  .controlHead {
    display: flex;
    background-color: var(--color-background-primary);
    align-items: center;
    .controlIcon {
      margin-right: var(--space-1);
      font-size: 15px;
      color: var(--color-text-tertiary);
    }
    .dropdownIcon {
      margin-left: var(--space-1);
      font-size: var(--font-sm);
      color: var(--color-text-tertiary);
    }
    .controlName {
      color: var(--color-text-title);
      font-size: var(--font-sm);
      font-weight: 500;
    }
  }
`;

const SelectControlsWrap = styled(SelectControls)`
  .worksheetFilterColumnOptionList.menuList {
    width: 310px !important;
    max-height: 240px;
    .Item-content {
      padding: 0 var(--space-4);
    }
  }
`;

const NoImportItem = styled.div`
  cursor: pointer;
  height: 48px;
  padding: 0 15px;
  border: 1px solid var(--color-border-secondary);
  display: flex;
  align-items: center;
  .icon {
    margin-right: 3px;
  }
`;

function checkCellFullVisible(element: HTMLElement) {
  const left = element.offsetLeft;
  const top = element.offsetTop;
  const width = element.offsetWidth;
  const height = element.offsetHeight;
  let newLeft;
  let newTop;
  const viewport = element.parentElement?.parentElement;
  if (!viewport) throw new TypeError('Missing cell viewport');
  const scrollLeft = viewport.scrollLeft;
  const scrollTop = viewport.scrollTop;
  const gridWidth = viewport.clientWidth;
  const gridHeight = viewport.clientHeight;
  const rightVisible = left + width <= scrollLeft + gridWidth;
  const leftVisible = left >= scrollLeft;
  const topVisible = top >= scrollTop;
  const bottomVisible = top + height <= scrollTop + gridHeight;

  if (!leftVisible) {
    newLeft = left;
  }

  if (!rightVisible) {
    newLeft = left + width - gridWidth;
  }

  if (!topVisible) {
    newTop = top;
  }

  if (!bottomVisible) {
    newTop = top + height - gridHeight;
  }

  return {
    fullvisible: rightVisible && leftVisible && topVisible && bottomVisible,
    newLeft,
    newTop,
  };
}

export interface ControlTooltipProps {
  control: FormControl;
}

function ControlTooltip(props: ControlTooltipProps) {
  const { control } = props;

  if (!includes([WIDGETS_TO_API_TYPE_ENUM.DEPARTMENT, WIDGETS_TO_API_TYPE_ENUM.USER_PICKER], control.type)) {
    return null;
  }

  const tipText = {
    [WIDGETS_TO_API_TYPE_ENUM.DEPARTMENT]: _l('支持导入名称、部门系统ID'),
    [WIDGETS_TO_API_TYPE_ENUM.USER_PICKER]: _l(
      '支持导入姓名、手机号、邮箱、工号、人员ID。手机号前缀需要附带国家代码以及+号, 例如美国号码：+1**********',
    ),
  }[control.type!];
  return (
    <Tooltip title={tipText}>
      <Icon icon="info_outline" className="Font16 textTertiary mLeft8" />
    </Tooltip>
  );
}

function renderNormalHead(props: any) {
  const { controls, key, style, columnIndex }: { controls: FormControl[]; [key: string]: any } = props;
  const control = controls[columnIndex];
  return (
    <div key={key} style={style} className={'cell controlHead'}>
      {!!control && (
        <Fragment>
          <Icon icon={getIconByType(control.type)} className="controlIcon" />
          <div className="flex controlName ellipsis">{control.controlName}</div>
          <ControlTooltip control={control} />
        </Fragment>
      )}
    </div>
  );
}

renderNormalHead.propTypes = {
  controls: arrayOf(shape({})),
  key: number,
  style: shape({}),
  columnIndex: number,
};

function getCellWidth(width: number, columnCount: number, showNumber: any) {
  const averageWidth = (showNumber ? width - 60 : width) / (columnCount - (showNumber ? 1 : 0));
  return averageWidth > 150 ? averageWidth : 150;
}

function PreviewTable(props: any) {
  const {
    loading,
    activeIndex,
    mode = 'paste',
    height = 400,
    rowCount = 14,
    showNumber = false,
    rowStartIndex,
    disableYScroll,
    width,
    controls,
    mapConfig = {},
    renderCellContent,
    onCellClick = () => {},
    onUpdateMapConfig = () => {},
  }: { controls: FormControl[]; [key: string]: any } = props;
  let columnCount = mode === 'paste' ? controls.length : Object.keys(mapConfig).length;

  if (props.columnCount && props.columnCount > columnCount) {
    columnCount = props.columnCount;
  }

  if (showNumber) {
    columnCount = columnCount + 1;
  }

  const tableRef = useRef<FixedTableHandle | null>(null);
  const tableHandle = (): FixedTableHandle => {
    if (!tableRef.current) throw new TypeError('Missing fixed table handle');
    return tableRef.current;
  };
  useEffect(() => {
    const tableDom = tableRef.current?.dom.current;

    if (!tableDom) {
      return;
    }

    const activeCell = tableDom.querySelector<HTMLElement>('.cell.active');

    if (activeCell) {
      const result = checkCellFullVisible(activeCell);

      if (!result.fullvisible) {
        tableHandle().setScroll(result.newLeft, result.newTop);
      }
    }
  });
  useEffect(() => {
    try {
      tableHandle().forceUpdate();
    } catch (err) {
      console.log(err);
    }
  }, [columnCount]);
  const cellWidth = getCellWidth(width, columnCount, showNumber);
  const fullTableCount = Math.ceil(height / 34);
  return (
    <StyledFixedTable
      showHead
      ref={tableRef}
      loading={loading}
      disableYScroll={disableYScroll}
      width={width}
      height={height}
      rowHeight={34}
      getColumnWidth={(columnIndex: any) => (showNumber && columnIndex === 0 ? 60 : cellWidth)}
      rowCount={rowCount > fullTableCount ? rowCount : fullTableCount}
      columnCount={columnCount}
      leftFixedCount={showNumber ? 1 : 0}
      Cell={({ style, key, data, ...rest }: FixedTableCellProps) => {
        const { columnIndex, rowIndex } = getIndex({
          columnIndex: rest.columnIndex,
          rowIndex: rest.rowIndex,
          ...(data.grid || {}),
        });
        const index = rowIndex! * columnCount + columnIndex!;

        if ((_.get(data, 'grid.id') || '').startsWith('top')) {
          if (showNumber && columnIndex === 0) {
            return typeof rowStartIndex === 'undefined' ? (
              <div key={key} style={style} className="cell controlHead " />
            ) : (
              <div key={key} style={style} className="cell TxtCenter ">
                {rowStartIndex !== 0 && rowStartIndex}
              </div>
            );
          }

          if (mode === 'paste') {
            return renderNormalHead({
              controls,
              style,
              key,
              columnIndex,
            });
          }

          const controlId = mapConfig[columnIndex! - 1];
          const control = controlId && _.find(controls, { controlId });
          return (
            <Trigger
              action={['click']}
              popup={
                <SelectControlsWrap
                  className="lightTheme"
                  controls={controls}
                  filterColumnClassName={'menuList'}
                  selected={controlId}
                  footer={
                    <NoImportItem
                      onClick={() => {
                        onUpdateMapConfig(columnIndex! - 1, undefined);
                      }}
                    >
                      <Icon icon="file_upload_off" className="Font15 textDisabled" />
                      {_l('不导入此列')}
                    </NoImportItem>
                  }
                  onAdd={(newControl: any) => {
                    onUpdateMapConfig(columnIndex! - 1, newControl.controlId);
                  }}
                />
              }
              getPopupContainer={() => document.body}
              popupAlign={{
                points: ['tr', 'br'],
                overflow: {
                  adjustX: true,
                  adjustY: true,
                },
              }}
            >
              <div key={key} style={style} className="cell controlHead Hand">
                <Icon
                  icon={control ? getIconByType(control.type) : 'file_upload_off'}
                  className={cx('controlIcon', { textDisabled: !control })}
                />
                <div className="flex controlName overflowHidden">
                  {control ? (
                    <div className="ellipsis overflowHidden" title={control.controlName}>
                      {control.controlName}
                    </div>
                  ) : (
                    <div className="ellipsis textPlaceholder">{_l('不导入此列')}</div>
                  )}
                </div>
                {!!control && <ControlTooltip control={control} />}
                <Icon icon="arrow-down" className="dropdownIcon" />
              </div>
            </Trigger>
          );
        }

        return (
          <div
            key={key}
            style={Object.assign(
              {},
              style,
              index === activeIndex ? { boxShadow: 'inset 0px 0px 0px 1px var(--color-primary)' } : {},
            )}
            className={cx('cell', {
              active: index === activeIndex,
              oddRow: rowIndex! % 2 === 1,
              TxtCenter: showNumber && columnIndex === 0,
            })}
            onClick={() => {
              onCellClick(index, { columnIndex, rowIndex });
            }}
          >
            {(() => {
              if (showNumber && columnIndex === 0 && rowIndex! < rowCount) {
                return rowIndex + (rowStartIndex || 0) + 1;
              } else if (_.isFunction(renderCellContent)) {
                return renderCellContent({ index, rowIndex, columnIndex: showNumber ? columnIndex! - 1 : columnIndex });
              } else {
                return;
              }
            })()}
          </div>
        );
      }}
    />
  );
}

PreviewTable.propTypes = {
  loading: bool,
  activeIndex: number,
  mode: string,
  height: number,
  rowCount: number,
  showNumber: bool,
  disableYScroll: bool,
  width: number,
  rowStartIndex: number,
  controls: arrayOf(shape({})),
  mapConfig: arrayOf(shape({})),
  renderCellContent: func,
  onUpdateMapConfig: func,
  onCellClick: func,
};

export default autoSize(PreviewTable);
