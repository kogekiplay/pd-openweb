import React, { useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import SelectStartOrEnd from 'src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/SelectStartOrEnd';
import SelectStartOrEndGroups from 'src/pages/worksheet/common/ViewConfig/components/SelectStartOrEndControl/SelectStartOrEndGroups';
import { updateViewAdvancedSetting } from 'src/pages/worksheet/common/ViewConfig/util.js';
import { isIllegal, isIllegalFormat } from 'src/pages/worksheet/views/CalendarView/util';
import { getAdvanceSetting, isTimeStyle } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { getTimeControls } from '../CalendarView/util';

type TimeFieldsProps = {
  base?: { viewId: string } | undefined;
  view: any;
  controls?: any[] | undefined;
  timeControls?: any[];
  mustEnd?: boolean;
  begindateOrFirst?: boolean;
  mustSameType?: boolean;
  isCalendarcids?: boolean;
  saveView(viewId: string, changes: { advancedSetting: Record<string, any>; editAttrs: string[]; editAdKeys: string[] }): void;
  [prop: string]: any;
};

const BtnForSure = styled.div`
  padding: 0 var(--space-8);
  line-height: 36px;
  height: 36px;
  color: var(--color-white);
  background-color: var(--color-primary);
  border-radius: var(--radius-sm);
  outline: none;
  cursor: pointer;
  border: 1px solid transparent;
  margin-top: var(--space-8);
  box-sizing: border-box;
  display: inline-block;
  &.isUnAb {
    background-color: var(--color-primary-light);
    cursor: not-allowed;
  }
  &:focus-visible {
    box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
  }
`;

export default function SelectFieldForStartOrEnd(props: TimeFieldsProps) {
  const {
    base,
    saveView,
    mustEnd,
    begindateOrFirst, //begindate为空时可以以第一个控件为begindate
    mustSameType, //必须同类型
    isCalendarcids, //日历视图多组时间设置
  } = props;
  const { viewId } = base!;
  const [view, setView] = useState(props.view || {});
  const [isUnAb, setIsUnAb] = useState<boolean | undefined>();
  let { begindate = '', enddate = '', calendarcids = '[]' } = getAdvanceSetting(view);
  let timeControls = props.timeControls || getTimeControls(props.controls);
  begindate = begindate ? begindate : begindateOrFirst ? (timeControls[0] || {}).controlId : '';
  useEffect(() => {
    setView(props.view);
  }, [props.view]);
  useEffect(() => {
    let ids;

    try {
      ids = JSON.parse(calendarcids);
    } catch (error) {
      console.log(error);
      ids = calendarcids;
      console.log(error);
    }

    let obj = isCalendarcids
      ? {
          calendarcids: ids.length <= 0 ? JSON.stringify([{ begin: begindate }]) : calendarcids,
        }
      : { begindate };
    setView({
      ...view,
      advancedSetting: updateViewAdvancedSetting(view, { ...obj }),
    });
    let end;
    let start;

    if (!isCalendarcids) {
      start = begindate
        ? props.controls!.find((it: FormControl) => it.controlId === begindate) || {}
        : begindateOrFirst
          ? timeControls[0] || {}
          : {};
      end = enddate ? props.controls!.find((it: FormControl) => it.controlId === enddate) || {} : {};
    } else {
      start =
        ids.length > 0 && ids[0].begin
          ? props.controls!.find((it: FormControl) => it.controlId === ids[0].begin) || {}
          : begindateOrFirst
            ? timeControls[0] || {}
            : {};
      end =
        ids.length > 0 && ids[0].end ? props.controls!.find((it: FormControl) => it.controlId === ids[0].end) || {} : {};
    }

    let listData = ids.map((o: { begin?: string; end?: string }) => {
      return {
        startData: props.controls!.find((it: FormControl) => it.controlId === o.begin) || {},
        endData: props.controls!.find((it: FormControl) => it.controlId === o.end) || {},
      };
    });
    let isErr =
      !start.controlId || //是否已选择开始时间
      (mustEnd && !end.controlId) || //是否必须有开始和结束时间
      (mustSameType && isTimeStyle(start) !== isTimeStyle(end)) || //是否必须同类型
      (isCalendarcids && isIllegalFormat(listData)) ||
      (!isCalendarcids && isIllegal(start)) ||
      isIllegal(end);
    setIsUnAb(isErr);
  }, [begindate, enddate, calendarcids, props.controls]);
  const handleChangeFn = (obj: { advancedSetting?: { begindate?: string; enddate?: string; calendarcids?: string } }) => {
    let {
      begindate = begindateOrFirst ? (timeControls[0] || {}).controlId : '',
      enddate,
      calendarcids = '[]',
    } = obj.advancedSetting || {};

    try {
      calendarcids = JSON.parse(calendarcids);
    } catch (error) {
      console.log(error);
    }

    let objs = isCalendarcids
      ? {
          calendarcids:
            calendarcids.length <= 0 ? JSON.stringify([{ begin: begindate }]) : getAdvanceSetting(obj).calendarcids,
        }
      : { begindate, enddate };
    saveView(viewId, {
      advancedSetting: { ...objs },
      editAttrs: ['advancedSetting'],
      editAdKeys: Object.keys(objs),
    });
  };

  return (
    <React.Fragment>
      {isCalendarcids ? (
        <SelectStartOrEndGroups
          {...props}
          controls={props.controls}
          begindate={begindate}
          enddate={enddate}
          view={view}
          handleChange={(obj: Record<string, string>) => {
            setView({
              ...view,
              advancedSetting: updateViewAdvancedSetting(view, {
                ..._.omit(obj, ['begindate', 'enddate']),
              }),
            });
          }}
        />
      ) : (
        <SelectStartOrEnd
          {...props}
          view={view}
          controls={props.controls}
          begindate={begindate}
          enddate={enddate}
          beginIsDel={begindate && !props.controls!.find((a: FormControl) => a.controlId === begindate)}
          endIsDel={enddate && !props.controls!.find((a: FormControl) => a.controlId === enddate)}
          handleChange={(obj: Record<string, string>) => {
            setView({
              ...view,
              advancedSetting: updateViewAdvancedSetting(view, { ...obj }),
            });
          }}
        />
      )}
      <BtnForSure
        role="button"
        tabIndex={isUnAb ? -1 : 0}
        aria-disabled={isUnAb}
        className={cx({
          isUnAb: isUnAb,
        })}
        onClick={() => {
          if (isUnAb) {
            return;
          }

          if (begindate) {
            handleChangeFn(view);
          } else {
            alert(_l('请选择开始和结束时间'), 3);
          }
        }}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') {
            return;
          }
          e.preventDefault();
          if (isUnAb) {
            return;
          }
          if (begindate) {
            handleChangeFn(view);
          } else {
            alert(_l('请选择开始和结束时间'), 3);
          }
        }}
      >
        {_l('确认')}
      </BtnForSure>
    </React.Fragment>
  );
}
