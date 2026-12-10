import { useEffect, useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getStrBytesLength } from 'src/pages/Role/PortalCon/tabCon/util-pure.js';
import { getIconByType } from 'src/pages/widgetConfig/util';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util.js';
import { getStringBytes } from 'src/utils/common';
import type { FormControl } from 'src/utils/controlTypes';
import AddControlDiaLog from './AddControlDiaLog';
import SelectStartOrEnd from './SelectStartOrEnd';

const WrapFragment = styled.div`
  .addMarkInput,
  .addMark {
    width: 96px;
    margin-top: var(--space-4);
    height: 36px;
    line-height: 36px;
    margin-left: 10px;
  }
  .addMarkInput {
    background: var(--color-background-primary);
    /* 【和旁边的下拉框用同一个边框档】这个输入框就贴在「开始」那个字段选择器右边、
       同样 36px 高。原先用的是 secondary，而抽屉里所有 antd 控件的边框
       走的是 primary——实测这一屏 4 个控件用 primary，只有它一个用 secondary，
       并排放着就是它比邻居浅一档。 */
    border: 1px solid var(--color-border-primary);
    opacity: 1;
    border-radius: var(--radius-sm);
    padding: 0 var(--space-3);
    &:focus {
      border: 1px solid var(--color-primary);
    }
  }
  .addMark {
    &:hover {
      color: var(--color-primary-text) !important;
    }
  }
  .addCalendarcids {
    &:hover {
      color: var(--color-primary-text) !important;
      i {
        color: var(--color-primary-text) !important;
      }
    }
  }
`;
const WrapCon = styled.div`
  display: flex;
  .settingContent {
    flex: 1;
    max-width: 330px;
  }

  .deleted {
    opacity: 0;
    margin-top: var(--space-4);
    height: 36px;
    line-height: 36px;
    margin-left: 10px;
    &.option0 {
      opacity: 0 !important;
    }
    color: var(--color-text-tertiary);
    &:hover {
      color: var(--color-error-text);
    }
  }
  &:hover {
    .deleted {
      opacity: 1;
    }
  }
`;
const Wrap = styled.div`
  max-height: 300px;
  overflow-y: auto;
  width: 200px;
  background: var(--color-background-primary);
  padding: 6px 0;
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
  div {
    height: 36px;
    padding: 0 var(--space-4);
    line-height: 36px;
    .icon-event:before {
      vertical-align: middle;
    }
    &:hover {
      background: var(--color-primary-solid);
      color: var(--color-white) !important;
      i {
        color: var(--color-white) !important;
      }
    }
  }
`;

type CalendarDatePair = { begin?: string | undefined; end?: string | undefined; mark?: string | undefined };
type CalendarGroupProps = {
  view?: { advancedSetting?: Record<string, string> | undefined } | undefined;
  handleChange(patch: Record<string, string>): void;
  timeControls?: FormControl[] | undefined;
  begindateOrFirst?: boolean | undefined;
  controls?: FormControl[] | undefined;
  begindate?: string | undefined;
  enddate?: string | undefined;
  updateWorksheetControls?: React.ComponentProps<typeof AddControlDiaLog>['onAdd'];
  worksheetId?: string | undefined;
  sheetSwitchPermit?: Parameters<typeof setSysWorkflowTimeControlFormat>[1];
  [extra: string]: unknown;
};

export default function SelectStartOrEndGroups(props: CalendarGroupProps) {
  let {
    view = {},
    handleChange,
    timeControls = [],
    begindateOrFirst, //begindate为空时可以以第一个控件为begindate
    controls = [],
    begindate,
    enddate,
    updateWorksheetControls,
    worksheetId,
    sheetSwitchPermit = [],
  } = props;
  timeControls = setSysWorkflowTimeControlFormat(timeControls, sheetSwitchPermit);
  let $ref = useRef<HTMLInputElement>(null);
  const [calendarcids, setCalendarcids] = useState<CalendarDatePair[]>([]);
  const [visible, setVisible] = useState(false);
  const [showInput, setShowInput] = useState<number | undefined>();
  const [calendarIds, setCalendarIds] = useState<(string | undefined)[]>([]);
  const [visibleAddControlDiaLog, setVisibleAddControlDiaLog] = useState(false);

  const getData = () => {
    let calendarcids: CalendarDatePair[] = [];

    try {
      calendarcids = safeParse(_.get(view, ['advancedSetting', 'calendarcids']), 'array');
    } catch (error) {
      console.log(error);
      calendarcids = [];
    }

    if (calendarcids.length <= 0 && begindateOrFirst) {
      calendarcids = begindate
        ? [{ begin: begindate, end: enddate }]
        : [
            {
              begin: (timeControls[0] || {}).controlId,
            },
          ];
    }

    return calendarcids;
  };

  useEffect(() => {
    let data = getData();
    setCalendarcids(data);
    setCalendarIds(
      data
        .map(o => o.begin)
        .concat(data.map(o => o.end))
        .filter(o => !!o),
    );
  }, [_.get(view, ['advancedSetting', 'calendarcids'])]);

  return (
    <WrapFragment>
      {calendarcids.map((o, i) => {
        return (
          <WrapCon key={i}>
            <SelectStartOrEnd
              {...props}
              allowClear
              classNames="groupSelectStartOrEnd InlineFlex"
              canAddTimeControl
              i={i}
              begindate={o.begin}
              enddate={o.end}
              timeControls={timeControls.filter(
                item =>
                  !(calendarIds.includes(item.controlId) && item.controlId !== o.begin && item.controlId !== o.end),
              )}
              beginIsDel={o.begin && !controls.find((a: FormControl) => a.controlId === o.begin)}
              endIsDel={o.end && !controls.find((a: FormControl) => a.controlId === o.end)}
              handleChange={(data: { begindate?: string; enddate?: string }) => {
                // begindate ,enddate
                if (!data.begindate && !data.enddate) {
                  handleChange({
                    calendarcids: JSON.stringify(calendarcids.filter(item => o.begin !== item.begin)),
                  });
                } else {
                  handleChange({
                    calendarcids: JSON.stringify(
                      calendarcids.map((item, n) => {
                        if (n === i) {
                          return {
                            mark: item.mark,
                            begin: data.begindate,
                            end: data.enddate,
                          };
                        } else {
                          return item;
                        }
                      }),
                    ),
                  });
                }
              }}
            />
            {o.mark || showInput === i ? (
              <input
                name="selectStartOrEndControlSelectStartOrEndGroups"
                autoComplete="off"
                className="addMarkInput"
                value={o.mark}
                key={i + 'input'}
                ref={showInput === i ? $ref : null}
                onChange={e => {
                  setShowInput(i);
                  setCalendarcids(
                    calendarcids.map(item => {
                      if (item.begin === o.begin && item.end === o.end) {
                        return {
                          ...item,
                          mark: e.target.value.trim(),
                        };
                      } else {
                        return item;
                      }
                    }),
                  );
                }}
                onBlur={e => {
                  setShowInput(undefined);
                  let str =
                    getStringBytes(e.target.value.trim()) <= 20 //10个中文字符
                      ? e.target.value.trim()
                      : getStrBytesLength(e.target.value.trim(), 20);
                  // if (getStringBytes(e.target.value.trim()) > 20) {
                  //   alert(_l('最多只能输入20个字节'));
                  // }
                  handleChange({
                    calendarcids: JSON.stringify(
                      calendarcids.map(item => {
                        if (item.begin === o.begin && item.end === o.end) {
                          return {
                            ...item,
                            mark: str,
                          };
                        } else {
                          return item;
                        }
                      }),
                    ),
                  });
                }}
              />
            ) : (
              <span
                className="addMark Hand textSecondary InlineFlex flex-shrink-0 alignItemsCenter"
                onClick={() => {
                  setShowInput(i);
                  setTimeout(() => {
                    $ref.current && $ref.current.focus();
                  }, 300);
                }}
              >
                <Icon icon="add" className="Font16 mRight5" />
                {_l('标签')}
              </span>
            )}
            <Icon
              icon="trash"
              className={cx('Font16 mRight5 deleted Hand InlineFlex flex-shrink-0', {
                option0: calendarcids.length <= 1,
              })}
              onClick={() => {
                if (calendarcids.length <= 1) {
                  return;
                }

                handleChange({
                  calendarcids: JSON.stringify(calendarcids.filter((_item, n) => n !== i)),
                });
              }}
            />
          </WrapCon>
        );
      })}
      {/* 最多只能添加10组 */}
      {calendarcids.length < 10 && (
        <Trigger
          action={['click']}
          popupVisible={visible}
          onPopupVisibleChange={visible => {
            setVisible(visible);
          }}
          popup={
            <Wrap>
              {timeControls
                .filter(o => !calendarIds.includes(o.controlId))
                .map((o, index) => {
                  return (
                    <div
                      key={index}
                      className="Hand WordBreak overflow_ellipsis"
                      onClick={() => {
                        handleChange({
                          calendarcids: JSON.stringify(
                            calendarcids.concat({
                              begin: o.controlId,
                            }),
                          ),
                        });
                        setVisible(false);
                      }}
                    >
                      <Icon icon={getIconByType(o.type)} className="textTertiary mRight12 Font16" />
                      {o.controlName}
                    </div>
                  );
                })}

              <div
                className="colorPrimary Hand"
                onClick={() => {
                  setVisibleAddControlDiaLog(true);
                  setVisible(false);
                }}
              >
                <Icon icon="plus" className="mRight12 Font16" />
                {_l('添加日期字段')}
              </div>
            </Wrap>
          }
          getPopupContainer={() => document.body}
          popupAlign={{
            points: ['tl', 'bl'],
            overflow: {
              adjustX: true,
              adjustY: true,
            },
          }}
        >
          <span className="addCalendarcids Hand textSecondary pBottom5 mTop24 InlineBlock bold">
            <Icon icon="add" className="Font16 mRight5" />
            {_l('添加一组日期字段')}
          </span>
        </Trigger>
      )}

      {visibleAddControlDiaLog && (
        <AddControlDiaLog
          visible={visibleAddControlDiaLog}
          setVisible={visibleAddControlDiaLog => setVisibleAddControlDiaLog(visibleAddControlDiaLog)}
          // type={15} //默认日期
          addName={_l('日期')} //默认新建日期
          controls={controls}
          onAdd={data => {
            updateWorksheetControls!(data);
          }}
          onChange={value => {
            handleChange({
              calendarcids: JSON.stringify(
                calendarcids.concat({
                  begin: value,
                }),
              ),
            });
          }}
          title={_l('添加日期字段')}
          enumType={'DATE'}
          worksheetId={worksheetId}
        />
      )}
    </WrapFragment>
  );
}
