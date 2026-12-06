import { useSetState } from 'react-use';
import cx from 'classnames';
import moment from 'moment';
import Trigger from '@rc-component/trigger';
import addRecord from 'worksheet/common/newRecord/addRecord';
import { controlState } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import { WrapChoose } from './styles';

interface CalendarDay {
  date: moment.MomentInput;
  view: { type: string };
}

interface CalendarSource {
  begin: string;
  end: string;
  mark?: string | undefined;
  startFormat?: string | undefined;
  endFormat?: string | undefined;
  startData: FormControl;
}

type SelectedCalendarTime = { startStr?: string | undefined; endStr?: string | undefined; allDay?: boolean | undefined };

interface CalendarIdsProps {
  item: CalendarDay;
  calendarInfo: CalendarSource[];
  isHide?: boolean | undefined;
  canNew?: boolean | undefined;
  calendarview: { calendarData?: { calendarInfo?: CalendarSource[] | undefined } | undefined };
  changeEventFn?: ((event: { rowId?: string; data: CalendarSource; calendar: Record<string, unknown> }) => void) | undefined;
  selectTimeInfo?: SelectedCalendarTime | undefined;
  changeData?: RecordRow | null | undefined;
  onChangeState?: ((change: { changeData?: null; selectTimeInfo?: SelectedCalendarTime }) => void) | undefined;
  base?: { worksheetId?: string | undefined } | undefined;
  getEventsFn?: (() => void) | undefined;
  updateCalendarEventIsAdd: (isAdd: boolean) => void;
  onChangeClickData: (data: null) => void;
  random?: number | string | undefined;
  clickData?: unknown;
}

export default function (props: CalendarIdsProps) {
  const {
    item,
    calendarInfo,
    isHide,
    canNew,
    calendarview,
    changeEventFn = () => {},
    selectTimeInfo = {},
    changeData = {},
    onChangeState = () => {},
    base = {},
    getEventsFn = () => {},
    updateCalendarEventIsAdd,
    onChangeClickData,
    random,
  } = props;

  if (!canNew) {
    return '';
  }

  const [{ popupVisible }, setState] = useSetState<{ popupVisible: boolean | string }>({
    popupVisible: false,
  });
  let date = moment(item.date).format('YYYY-MM-DD');

  const addRecordInfo = (defaultFormData: { [x: number]: string }) => {
    const { worksheetId } = base;
    addRecord({
      showFillNext: true,
      worksheetId: worksheetId,
      defaultFormData,
      defaultFormDataEditable: true,
      directAdd: true,
      onAdd: () => {
        $('.fc-highlight').remove();
        getEventsFn();
        updateCalendarEventIsAdd(true);
        onChangeClickData(null);
        onChangeState({ changeData: null });
      },
    });
  };

  const useViewInfoUpdate = (o: CalendarSource, item: CalendarDay) => {
    //他表 公式 汇总 作为开始时间，不支持编辑
    if ([30, 31, 38, 53, 37].includes(o.startData.type!) || !controlState(o.startData).editable) {
      return alert(_l('当前日期字段不可编辑'), 3);
    }

    if (changeData && changeData.rowid) {
      changeEventFn({
        ...item,
        ...selectTimeInfo,
        ...changeData,
        rowId: changeData.rowid,
        data: o,
        calendar: {
          start: changeData[o.begin],
          end: changeData[o.end],
        },
      });
    } else {
      let startT = moment(selectTimeInfo.startStr ? selectTimeInfo.startStr : item.date).format(o.startFormat);
      let endT = selectTimeInfo.endStr
        ? !selectTimeInfo.allDay
          ? moment(selectTimeInfo.endStr).format(o.endFormat)
          : `${moment(selectTimeInfo.endStr).subtract(1, 'day').format('YYYY-MM-DD')} 23:59:59`
        : '';
      let data = selectTimeInfo.startStr
        ? {
            [o.begin]: startT,
            [o.end]: endT,
          }
        : {
            [o.begin]: startT,
          };
      addRecordInfo(data);
      onChangeState({ selectTimeInfo: {} });
    }
  };

  const renderPopup = (item: CalendarDay) => {
    const { calendarData = {} } = calendarview;
    const { calendarInfo = [] } = calendarData;
    return (
      <WrapChoose>
        {calendarInfo.map((o, index) => {
          return (
            <div
              key={index}
              className="setLi Hand WordBreak overflow_ellipsis"
              onClick={() => {
                setState({ popupVisible: '' });
                useViewInfoUpdate(o, item);
              }}
            >
              {_l('使用%0', o.mark || o.startData.controlName)}
            </div>
          );
        })}
      </WrapChoose>
    );
  };

  return (
    <Trigger
      popupVisible={popupVisible === `${date}`}
      action={['click']}
      popup={renderPopup(item)}
      getPopupContainer={() => document.body}
      onPopupVisibleChange={visible => {
        if (visible) {
          if (calendarInfo.length <= 1) {
            useViewInfoUpdate(calendarInfo[0]!, item);
          } else {
            setState({ popupVisible: `${date}` });
          }
        } else {
          setState({ popupVisible: '' });
        }
      }}
      popupAlign={{
        points: ['tc', 'bc'],
        offset: [0, 12],
        overflow: { adjustX: true, adjustY: true },
      }}
    >
      <span
        className={cx('add', { isTop: item.view.type !== 'dayGridMonth', Alpha0: isHide })}
        data-date={`${date}-${random}`}
      >
        +
      </span>
    </Trigger>
  );
}
