import React from 'react';
import { useSetState } from 'react-use';
import { Checkbox, InputNumber, Modal } from 'antd';
import _, { get } from 'lodash';
import styled from 'styled-components';
import { Button, Dropdown, Icon } from 'ming-ui';
import Tooltip from 'ming-ui/antd-components/Tooltip';
import worksheetAjax from 'src/api/worksheet';
import { WORKSHEET_ALLOW_SET_ALIGN_CONTROLS } from 'worksheet/constants/enum';
import { ALL_SYS } from 'src/pages/widgetConfig/config/widget.js';
import { getIconByType } from 'src/pages/widgetConfig/util';
import { sortControls } from 'src/pages/worksheet/common/ViewConfig/util.js';
import { controlIsNumber } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { getSummaryInfo } from 'src/utils/record';
import { directionData, showTypeData } from './batchSetOptions';
import BatchShowtypeDrop from './BatchShowtypeDrop';

const WrapCon = styled.div`
  overflow: auto;
  max-height: ${(window.innerHeight || document.body.clientHeight || document.documentElement.clientHeight) - 232}px;
  .headerCon {
    position: sticky;
    top: 0;
    z-index: 1;
  }
`;
const Wrap = styled.div`
  .liInput {
    width: 110px;
    margin-left: var(--space-2);
    .ant-input-number-actions {
      display: none;
    }
    .liInputPx {
      top: 7px;
      right: 12px;
    }
    .isText {
      &.ming.Dropdown.disabled,
      .dropdownTrigger.disabled {
        border-radius: var(--radius-sm);
      }
      &.ming.Dropdown .Dropdown--border,
      .dropdownTrigger .Dropdown--border {
        border-color: var(--color-background-secondary);
        border-radius: var(--radius-sm);
        overflow: hidden;
      }
      .icon-arrow-down-border {
        display: none;
      }
    }
  }
  .operate {
    width .Dropdown--input {
      width: 20px;
    }
  }
`;

type ColumnStyle = {
  cid?: string | undefined;
  direction?: number | 'sys' | undefined;
  width?: number | null | undefined;
  report?: number | undefined;
  showtype?: number | undefined;
  coverFillType?: number | undefined;
};
type AdvancedSettings = {
  liststyle?: string | undefined;
  sysids?: string | undefined;
  sheetcolumnwidths?: string | undefined;
  hierarchyViewType?: string | undefined;
};
type View = {
  viewType?: number | undefined;
  showControls?: string[] | undefined;
  advancedSetting?: AdvancedSettings | undefined;
};
type SheetInfo = { advancedSetting?: AdvancedSettings | undefined };
type ViewUpdate = View & { editAttrs: string[]; editAdKeys: string[]; advancedSetting: { liststyle: string } };

export interface BatchSetProps {
  columns?: FormControl[] | undefined;
  view?: View | undefined;
  currentSheetInfo?: SheetInfo | undefined;
  visible?: boolean | undefined;
  worksheetId?: string | undefined;
  appId?: string | undefined;
  onClose: () => void;
  onDismiss?: (() => void) | undefined;
  updateCurrentView?: ((data: ViewUpdate) => void) | undefined;
  updateWorksheetInfo?: ((data: SheetInfo) => void) | undefined;
  onStyleChange?: { change(styles: ColumnStyle[]): void }['change'] | undefined;
}

const getListstyle = (a: string | undefined, b: string | undefined) => {
  const time1 = _.get(safeParse(a), 'time') || 0;
  const time2 = _.get(safeParse(b), 'time') || 0;
  const { styles }: { styles?: ColumnStyle[] } = safeParse(time1 > time2 ? a : b) || {};
  return { styles, applyToAll: time2 > time1 };
};

const canSetDirection = (o: FormControl) => {
  return (
    WORKSHEET_ALLOW_SET_ALIGN_CONTROLS.includes((o.type === 30 ? o.sourceControlType : o.type)!) ||
    ['ctime', 'utime'].includes(o.controlId!)
  );
};

export default function BatchSetDialog(props: BatchSetProps) {
  const {
    columns,
    view = {},
    currentSheetInfo,
    onClose,
    visible,
    worksheetId,
    appId,
    updateCurrentView = () => {},
    updateWorksheetInfo = () => {},
    onStyleChange = () => {},
  } = props;
  const liststyle = getListstyle(
    _.get(view, 'advancedSetting.liststyle'),
    _.get(currentSheetInfo, 'advancedSetting.liststyle'),
  );

  const { showControls = [] } = view;
  const isTreeTableView = view.viewType === 2 && get(view, 'advancedSetting.hierarchyViewType') === '3';
  const list: FormControl[] = sortControls(
    columns!.filter(c => !!c.controlName && !_.includes([22, 10010, 43, 45, 49, 51, 52], c.type)),
  );

  const sysIds = _.get(view, 'advancedSetting.sysids') || ([] as string[]);
  const showList =
    showControls.length <= 0
      ? list.filter(o => !ALL_SYS.includes(o.controlId!) || sysIds.includes(o.controlId!))
      : list
          .filter(o => showControls.includes(o.controlId!))
          .sort((a, b) => {
            const indexA = showControls.indexOf(a.controlId!);
            const indexB = showControls.indexOf(b.controlId!);
            return indexA - indexB;
          });
  const hideList = list.filter(o => !showList.map(o => o.controlId).includes(o.controlId));
  const [{ applyToAll, state, styles, loading }, setState] = useSetState<{
    applyToAll: boolean;
    state: { isOpenShow: boolean; isOpenHide: boolean };
    styles: ColumnStyle[];
    loading: boolean;
  }>({
    applyToAll: !!_.get(liststyle, 'applyToAll'),
    state: { isOpenShow: true, isOpenHide: false },
    styles:
      liststyle.styles ||
      list
        .map(o => {
          const sheetcolumnwidths: Record<string, number> = safeParse(_.get(view, 'advancedSetting.sheetcolumnwidths'));

          const width = sheetcolumnwidths[o.controlId!];
          if (width) {
            return { cid: o.controlId, width };
          }
          return undefined;
        })
        .filter(o => o !== undefined),
    loading: false,
  });

  const changeValue = (data: ColumnStyle) => {
    if (!styles.find(o => o.cid === data.cid)) {
      setState({
        styles: styles.concat(data),
      });
      return;
    }

    const newStyles = styles.map(o => {
      if (data.cid === o.cid) {
        return { ...o, ...data };
      } else {
        return o;
      }
    });
    onStyleChange(newStyles);
    setState({
      styles: newStyles,
    });
  };

  const renderList = (type: 'Show' | 'Hide') => {
    const list = type === 'Show' ? showList : hideList;
    return (
      <React.Fragment>
        {type !== 'Show' && (
          <div
            className="Bold Hand hoverColorPrimary mTop20"
            onClick={() =>
              setState({
                state: {
                  ...state,
                  [`isOpen${type}`]: !state[`isOpen${type}`],
                },
              })
            }
          >
            <Icon type={state[`isOpen${type}`] ? 'arrow-down' : 'arrow-right-tip'} className={'textSecondary'} />
            <span className="mLeft5">
              {_l('隐藏')} {list.length || ''}
            </span>
          </div>
        )}
        {state[`isOpen${type}`] && (
          <div className="list">
            {list.map((o, index) => {
              const info: Partial<ColumnStyle> = {
                direction: controlIsNumber(o) ? 2 : 0,
                ...(styles.find(a => a.cid === o.controlId) || {}),
              };
              const summaryInfo = getSummaryInfo(o.sourceControlType || o.type, o);
              const directionDataConfig = canSetDirection(o)
                ? directionData
                : directionData.filter(o => [0, 1].includes(o.value));

              const hideReport =
                _.includes([10010, 33, 45, 47, 25], o.type) || (o.type === 30 && o.strDefault === '10');

              return (
                <div key={index} className="flexRow mTop8 alignItemsCenter">
                  <div className="flex flex-shrink-0 flexRow alignItemsCenter">
                    <Icon type={getIconByType(o.type)} className="textSecondary flex-shrink-0" />
                    <span className="mLeft5 WordBreak overflow_ellipsis flex" title={o.controlName}>
                      {o.controlName}
                    </span>
                  </div>
                  <Wrap className="flexRow alignItemsCenter justifyContentRight flex-shrink-0">
                    <div className="liInput">
                      {/* 单选，附件 */}
                      {[9, 10, 11, 14].includes((o.type === 30 ? o.sourceControlType : o.type)!) && (
                        <BatchShowtypeDrop
                          border
                          placeholder={_l('样式')}
                          menuStyle={{ width: 'auto', minWidth: '110px' }}
                          className="flex w100"
                          info={info}
                          control={o}
                          data={showTypeData.filter(a =>
                            (o.type === 30 ? o.sourceControlType : o.type)! === 14
                              ? [4, 5, 6].includes(a.value)
                              : (o.type === 30 ? o.sourceControlType : o.type)! === 10
                                ? [0, 7].includes(a.value)
                                : ![4, 5, 6].includes(a.value),
                          )}
                          changeValue={changeValue}
                        />
                      )}
                    </div>
                    <div className="liInput">
                      {/* // 文本、电话、数值、金额、邮件、日期、日期时间、时间、证件、地区、自动编号、检查框、公式、文本组合、等级、创建时间、最近修改时间、汇总、定位、级联选择、他表字段（根据关联的字段判断是否支持对齐） */}
                      <Dropdown
                        border
                        isAppendToBody
                        className={'flex w100'}
                        menuStyle={{ width: 'auto', minWidth: '110px' }}
                        value={info.direction}
                        data={directionDataConfig}
                        renderItem={item => {
                          return (
                            <div>
                              {item.text}
                              {item.value === 1 && !canSetDirection(o) && (
                                <span className="Alpha7 Font12">({_l('仅字段名称')})</span>
                              )}
                            </div>
                          );
                        }}
                        onChange={value => {
                          changeValue({
                            ...info,
                            cid: o.controlId,
                            direction: value,
                          });
                        }}
                      />
                    </div>
                    <div className="liInput Relative">
                      <InputNumber
                        type="number"
                        className="w100"
                        value={
                          Math.round(info.width as number) ||
                          ([1, 2].includes(o.type!) && o.attribute === 1 ? 350 : 150)
                        }
                        onChange={width => {
                          changeValue({
                            ...info,
                            cid: o.controlId,
                            width,
                          });
                        }}
                        max={1000}
                        min={20}
                      />
                      <span className="Absolute textTertiary liInputPx">px</span>
                    </div>
                    {!isTreeTableView && (
                      <div className="liInput">
                        <Dropdown
                          border
                          cancelAble
                          disabled={hideReport}
                          placeholder={_l('统计')}
                          isAppendToBody
                          className="flex w100"
                          value={info.report}
                          data={(summaryInfo.list || [])
                            .map(a => {
                              return { ...a, text: (a || {}).label || '' };
                            })
                            .filter(o => !!o.value)}
                          onChange={value => {
                            changeValue({
                              ...info,
                              cid: o.controlId,
                              report: value,
                            });
                          }}
                        />
                      </div>
                    )}
                  </Wrap>
                </div>
              );
            })}
          </div>
        )}
      </React.Fragment>
    );
  };

  const onSave = () => {
    if (loading) return;
    setState({ loading: true });
    const liststyle = JSON.stringify({ time: Date.now(), styles });
    const data = {
      advancedSetting: { liststyle },
      editAdKeys: ['liststyle'],
    };

    if (applyToAll) {
      worksheetAjax.editWorksheetSetting({ worksheetId, appId, ...data }).then(() => {
        updateWorksheetInfo({
          advancedSetting: { ..._.get(currentSheetInfo, 'advancedSetting'), liststyle },
        });
        setState({ loading: false });
        onClose();
      });
    } else {
      updateCurrentView({ ...view, editAttrs: ['advancedSetting'], ...data });
      setState({ loading: false });
      onClose();
    }
  };

  const onChangeBatchDirection = (data: number | 'sys' | undefined) => {
    const allList = [...showList, ...hideList];
    let batchStyles: ColumnStyle[] = [];
    allList.forEach(o => {
      let direction = data;

      if ('sys' === direction || (2 === direction && !canSetDirection(o))) {
        direction = controlIsNumber(o) ? 2 : 0;
      }

      const info = styles.find(a => o.controlId === a.cid);
      batchStyles = batchStyles.concat({ ...info, cid: o.controlId, direction });
    });
    setState({
      styles: batchStyles,
    });
  };

  const onChangeBatchAutoWidth = (value: string | undefined) => {
    if (value === 'autoWidth') {
      const getColumnWidth = window[`getTableColumnWidth-${worksheetId}`] as
        ((control: FormControl) => number) | undefined;
      if (getColumnWidth) {
        const widths: Record<string, number> = columns!
          .map(o => ({
            [o.controlId!]: getColumnWidth.call(window, o),
          }))
          .reduce((a, b) => ({ ...a, ...b }), {});
        setState({
          styles: [...showList, ...hideList].map(o => ({
            ...(styles.find(s => s.cid === o.controlId) || {}),
            cid: o.controlId,
            width: widths[o.controlId!],
          })),
        });
      }
    }
  };

  return (
    <Modal
      title={_l('编辑列样式')}
      open={visible!}
      onCancel={onClose}
      centered={true}
      mask={{ closable: false }}
      width={720}
      footer={[
        <div key={'0'} className="flexRow alignItemsCenter pTop6 pBottom6 pLeft8 pRight8">
          <div className="flex flexRow alignItemsCenter justifyContentLeft">
            <Checkbox checked={applyToAll} onChange={() => setState({ applyToAll: !applyToAll })}>
              {_l('同时应用到其它所有表格视图')}
            </Checkbox>
          </div>
          <Button type="link" onClick={onClose}>
            {_l('取消')}
          </Button>
          <Button type="primary" disabled={loading} onClick={onSave}>
            {_l('保存')}
          </Button>
        </div>,
      ]}
    >
      <div className="flexColumn">
        <WrapCon className="flex w100">
          <div className="headerCon flexRow alignItemsCenter textSecondary Bold Font13">
            <div className="flex">
              <span className="WordBreak">{_l('字段')}</span>
            </div>
            <Wrap className="flexRow alignItemsCenter justifyContentRight">
              <div className="liInput">
                <span className="">{_l('样式')}</span>
              </div>
              <div className="liInput flexRow alignItemsCenter">
                <span className="flex">{_l('对齐')}</span>
                <Dropdown
                  isAppendToBody
                  menuStyle={{ width: 180 }}
                  points={['tl', 'bl']}
                  offset={[-75, 0]}
                  className="operate"
                  data={[
                    {
                      value: 'sys',
                      text: (
                        <Tooltip title={_l('数值类型的字段右对齐，其他字段左对齐')} zIndex={10000} placement="left">
                          <div>{_l('系统默认')}</div>
                        </Tooltip>
                      ),
                    },
                    ...directionData,
                  ]}
                  onChange={onChangeBatchDirection}
                  renderPointer={() => {
                    return (
                      <Tooltip title={_l('批量设置')}>
                        <Icon className={'operateBtn Font18 hoverText'} icon="align_setting" />
                      </Tooltip>
                    );
                  }}
                />
              </div>
              <div className="liInput flexRow alignItemsCenter">
                <span className="flex">{_l('列宽')}</span>
                <Dropdown
                  isAppendToBody
                  menuStyle={{ width: 180 }}
                  points={['tl', 'bl']}
                  offset={[-75, 0]}
                  className="operate"
                  data={[
                    {
                      value: 'autoWidth',
                      text: _l('列宽适合内容'),
                    },
                  ]}
                  onChange={value => onChangeBatchAutoWidth(value)}
                  renderPointer={() => {
                    return (
                      <Tooltip title={_l('批量设置')}>
                        <Icon className={'operateBtn Font18 hoverText'} icon="align_setting" />
                      </Tooltip>
                    );
                  }}
                />
              </div>
              {!isTreeTableView && (
                <div className="liInput">
                  <span className="">{_l('统计')}</span>
                </div>
              )}
            </Wrap>
          </div>
          {renderList('Show')}
          {renderList('Hide')}
        </WrapCon>
      </div>
    </Modal>
  );
}
