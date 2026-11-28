import React, { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useSetState } from 'react-use';
import FullCalendar from '@fullcalendar/react';
// v7 的插件改成子路径入口，理由见 worksheet/views/CalendarView/index.tsx
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import themePlugin from '@fullcalendar/react/themes/classic';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import { FC_CLASS_COMPAT } from 'src/pages/worksheet/views/CalendarView/fcClassCompat';
import _ from 'lodash';
import LunarCalendar from 'lunar-calendar';
import moment from 'moment';
import { Icon } from 'ming-ui';
import { RecordInfoModal } from 'mobile/Record';
import * as actions from 'mobile/RecordList/redux/actions';
import { RECORD_COLOR_SHOW_TYPE } from 'worksheet/constants/enum';
import type { RootState } from 'src/redux/types';
import { pathCompletion } from 'src/utils/common';
import { getAdvanceSetting } from 'src/utils/control';
import RegExpValidator from 'src/utils/expression';
import DailySchedule from './components/DailySchedule';
import EventContent from './components/EventContent';
import IconDimension from './components/IconDimension';
import SchedulePopup from './components/SchedulePopup';
import WeeklyCalendar from './components/WeeklyCalendar';
import {
  filterDailyScheduleData,
  getCachedCalendarDimension,
  getCalendarDimensionCacheKey,
  saveCachedCalendarDimension,
  WEEK_DAYS,
} from './util';
import './index.less';

const initData = {
  calendarTitle: '',
  showTodayBtn: false,
  schedulesPopupVisible: false,
  dailyScheduleData: [],
  dateInfo: {},
  dimension: 'month' as 'month' | 'week',
  isNotScheduled: false,
  monthDay: moment().format('YYYY-MM-DD'),
};

const Calendar = memo(
  forwardRef((props: any, ref) => {
    const {
      controls = [],
      calendarView = {},
      initCalendarViewData = () => {},
      getCalendarData = () => {},
      base,
      appDetail,
      worksheetInfo,
      view,
      viewId,
      previewRecordId,
      updatePreviewRecordId,
      sheetSwitchPermit,
      isCharge,
      calenderNotScheduled,
      getNotScheduledEventList,
      resetCalendarNotScheduled,
      updateCalendarNotScheduled,
      deleteCalendarNotScheduled,
    } = props;
    const { calendarData = [], calendarFormatData = [] } = calendarView;
    const { unweekday = '' } = calendarData;
    const { weekbegin, showall = '0', unlunar, hour24 = '0' } = getAdvanceSetting(props.view);
    const weekBegin = weekbegin ? Number(weekbegin) % 7 : 1;
    const colortype = getAdvanceSetting(props.view).colortype || RECORD_COLOR_SHOW_TYPE.BG;
    const dimensionCacheKey = getCalendarDimensionCacheKey(base.worksheetId, viewId);

    const calendarRef = useRef(null);
    const lastRangeRef = useRef('');
    const weeklyCalendarRef = useRef(null);
    const dailyScheduleRef = useRef(null);
    const lastClickTimeRef = useRef(0);
    const clickTimerRef = useRef<NodeJS.Timeout | null>(null);
    const [
      {
        calendarTitle,
        showTodayBtn,
        schedulesPopupVisible,
        dailyScheduleData,
        dateInfo,
        dimension,
        isNotScheduled,
        monthDay, // 月／周共用的基准日期，切换维度时保持不变
      },
      setState,
    ] = useSetState(() => ({
      ...initData,
      dimension: getCachedCalendarDimension(dimensionCacheKey),
      monthDay: moment().format('YYYY-MM-DD'),
    }));

    const getCalendarApi = () => {
      return calendarRef.current?.getApi();
    };

    const updateTodayBtnVisibility = ({ start, end }) => {
      const today = moment().startOf('day');
      const inView = today.isSameOrAfter(moment(start)) && today.isBefore(moment(end));
      setState({ showTodayBtn: !inView });
    };

    const updateShowTodayBtn = showTodayBtn => {
      setState({ showTodayBtn });
    };

    const setCalendarTitle = (title: string) => {
      setState({ calendarTitle: title });
    };

    const getEventsFn = ({ view, end, start }) => {
      if (!view) return;

      updateTodayBtnVisibility({ start, end });
      // 更新标题
      setCalendarTitle(moment(view.title, 'YYYY年MM月').format('YYYY/MM'));
      // 获取起止时间
      let beginTime = moment(start).format('YYYY-MM-DD HH:mm');
      let endTime = moment(end).format('YYYY-MM-DD HH:mm');
      let searchData = {
        beginTime,
        endTime,
      };
      initCalendarViewData(searchData);
    };

    // 显示农历
    const getLunar = item => {
      if (unlunar !== '0') {
        return '';
      }

      let data = LunarCalendar.solarToLunar(item.date.getFullYear(), item.date.getMonth() + 1, item.date.getDate());
      return data.lunarDayName;
    };

    // 上月、下月、今天
    const navigateByType = (action: string) => {
      if (dimension === 'month') {
        const calendarApi = getCalendarApi();
        if (!calendarApi) return;

        switch (action) {
          case 'prev':
            calendarApi.prev();
            break;
          case 'next':
            calendarApi.next();
            break;
          case 'today':
            calendarApi.today();
            break;
        }

        // 与 PC FullCalendar 一致：翻月取目标月 1 日，“今天”取当天。
        setState({ monthDay: moment(calendarApi.getDate()).format('YYYY-MM-DD') });
        return;
      }

      const _weeklyCalendarRef = weeklyCalendarRef.current;
      if (!_weeklyCalendarRef) return;
      switch (action) {
        case 'prev':
          _weeklyCalendarRef?.shiftWeek(-1);
          break;
        case 'next':
          _weeklyCalendarRef?.shiftWeek(1);
          break;
        case 'today':
          _weeklyCalendarRef?.goToday();
          break;
      }
    };

    const getMonthCalendarData = () => {
      const calendarApi = getCalendarApi();
      if (!calendarApi) return;
      const { view } = calendarApi;
      getEventsFn({
        view,
        start: view.activeStart,
        end: view.activeEnd,
      });
    };

    const recordUpdateCallback = (rowid: string, rowData) => {
      // 未排期弹层的数据需要手动更新
      if (isNotScheduled) {
        updateCalendarNotScheduled(rowid, rowData);
        return;
      }

      refreshCalendarViewData();
    };

    const recordDeleteCallback = (rowid: string) => {
      if (isNotScheduled) {
        deleteCalendarNotScheduled(rowid);
        return;
      }

      refreshCalendarViewData();
    };

    const refreshCalendarViewData = () => {
      if (dimension === 'month') {
        getMonthCalendarData();
      } else {
        weeklyCalendarRef.current?.refreshOneDayCalendarData();
      }

      getNotScheduledEventList({ onlyGetCount: true });
    };

    const handleMoreClick = info => {
      const now = Date.now();

      // 模拟双击
      if (now - lastClickTimeRef.current < 300) {
        clearTimeout(clickTimerRef.current);
      } else {
        clickTimerRef.current = setTimeout(() => {
          const dailyScheduleData = filterDailyScheduleData(calendarFormatData, info.date);
          setState({ dailyScheduleData, schedulesPopupVisible: true, dateInfo: info });
        }, 200);
      }

      lastClickTimeRef.current = now;
    };

    const openRecord = item => {
      const { clicktype, clickcid } = view.advancedSetting || {};
      // clicktype：点击操作 空或者0：打开记录 1：打开链接 2：无
      if (clicktype === '2') return;
      if (clicktype === '1') {
        let value = item[clickcid];

        if (RegExpValidator.isURL(value)) {
          window.open(value);
        }

        return;
      }

      if (window.isMingDaoApp && window.APP_OPEN_NEW_PAGE) {
        window.location.href = pathCompletion(
          `/mobile/record/${base.appId}/${base.worksheetId}/${base.viewId || view.viewId}/${item.rowid}`,
        );
        return;
      }

      updatePreviewRecordId(item.rowid);
    };

    const openRecordWithDailySchedule = item => {
      setState({ isNotScheduled: false });
      openRecord(item);
    };

    const openRecordWithNotScheduled = item => {
      setState({ isNotScheduled: true });
      openRecord(item);
    };

    const changeCalendarDimension = () => {
      const nextDimension = dimension === 'month' ? 'week' : 'month';
      saveCachedCalendarDimension(dimensionCacheKey, nextDimension);
      setState({ dimension: nextDimension, showTodayBtn: false });
    };

    const changeMonthDay = day => {
      setState({ monthDay: day });
    };

    useLayoutEffect(() => {
      lastRangeRef.current = '';
      setState({
        ...initData,
        dimension: getCachedCalendarDimension(dimensionCacheKey),
        monthDay: moment().format('YYYY-MM-DD'),
      });
      getCalendarData();
      getNotScheduledEventList({ onlyGetCount: true });
      return () => {
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current);
        }
      };
    }, [viewId, dimensionCacheKey]);

    useEffect(() => {
      if (dimension === 'month') {
        getMonthCalendarData();
      }
    }, [viewId, dimension]);

    useEffect(() => {
      if (schedulesPopupVisible) {
        const dailyScheduleData = filterDailyScheduleData(calendarFormatData, dateInfo.date);
        setState({ dailyScheduleData });
        dailyScheduleRef.current?.updateDailyScheduleData(dailyScheduleData);
      }
    }, [viewId, calendarFormatData]);

    useImperativeHandle(ref, () => ({
      refreshCalendarViewData,
      dimension,
    }));

    return (
      <div className="mobileBoxCalendar" key={`calendar-${viewId}`}>
        <IconDimension dimension={dimension} changeDimension={changeCalendarDimension} />
        <div className="customCalendarHeader">
          <div className="calendarTitle">{calendarTitle}</div>
          <div className="calendarToolbar">
            <SchedulePopup
              controls={controls}
              base={base}
              worksheetInfo={worksheetInfo}
              view={view}
              calenderNotScheduled={calenderNotScheduled}
              getNotScheduledEventList={getNotScheduledEventList}
              resetCalendarNotScheduled={resetCalendarNotScheduled}
              openRecord={openRecordWithNotScheduled}
              refreshCalendarViewData={refreshCalendarViewData}
            />
            <div className="toolbarBox">
              {showTodayBtn && (
                <div className="toolbarItem todayBtn" onClick={() => navigateByType('today')}>
                  {_l('今天')}
                </div>
              )}
              <div className="toolbarItem" onClick={() => navigateByType('prev')}>
                <Icon icon="navigate_before" />
              </div>
              <div className="toolbarItem" onClick={() => navigateByType('next')}>
                <Icon icon="navigate_next" />
              </div>
            </div>
          </div>
        </div>
        {dimension === 'month' ? (
          <div className="fullCalendarWrapper">
            <FullCalendar
              key={`calendar-${viewId}-${monthDay}`}
              ref={calendarRef}
              {...FC_CLASS_COMPAT}
              plugins={[dayGridPlugin, interactionPlugin, themePlugin]}
              locale="zh-cn"
              initialView="dayGridMonth"
              initialDate={monthDay}
              defaultTimedEventDuration={'00:00:01'}
              events={calendarFormatData}
              headerToolbar={{
                start: '',
                center: '',
                end: '',
              }}
              height="100%"
              firstDay={weekBegin}
              dayMaxEventRows={showall === '0'}
              moreLinkContent={info => {
                return <div className="w100">{`+${info.num}`}</div>;
              }}
              allDayText={_l('全天')}
              eventOrder={'start'}
              eventTimeFormat={{
                hour: 'numeric',
                minute: '2-digit',
                meridiem: 'short',
                omitZeroMinute: true,
                hour12: hour24 === '0',
              }} // 任务的时间
              hiddenDays={
                unweekday.length >= 7
                  ? ''
                  : unweekday
                      .replace('7', '0')
                      .split('')
                      .map(o => {
                        return +o;
                      })
              } // 隐藏周几
              // v7：日号所在的顶部区改叫 dayCellTopContent
              dayCellTopContent={item => {
                return (
                  <React.Fragment>
                    <span className="lunar">{getLunar(item)}</span>
                    <div className="dayNumBox num">
                      <span className="txt">{item.dayNumberText.replace('日', '')}</span>
                    </div>
                  </React.Fragment>
                );
              }}
              dayHeaderContent={({ date }) => {
                return <div className="num">{WEEK_DAYS[date.getDay()]}</div>;
              }}
              // 初始化以及切换日期时触发
              datesSet={info => {
                const rangeKey = moment(info.start).format('YYYY-MM-DD') + '_' + moment(info.end).format('YYYY-MM-DD');
                // 避免重复执行业务逻辑
                if (rangeKey === lastRangeRef.current) return;
                lastRangeRef.current = rangeKey;
                // 可见范围包含月外补位日期，只用于取数，不覆盖月／周切换的基准日期。
                getEventsFn(info);
              }}
              // 任务日程的背景及文字颜色
              eventContent={arg => <EventContent eventArg={arg} colortype={colortype} />}
              eventDidMount={info => {
                // 让dateClick可以穿透任务条
                info.el.style.pointerEvents = 'none';
              }}
              // 点击日期
              dateClick={handleMoreClick}
              // v7 的 moreLinkClick 只收一个参数，jsEvent 被收进了 info 里
              moreLinkClick={info => {
                handleMoreClick({ ...info, dateStr: moment(info.date).format('YYYY-MM-DD') });
                // 阻止所有默认行为
                info.jsEvent.preventDefault();
                info.jsEvent.stopPropagation();
                return;
              }}
            />
          </div>
        ) : (
          <WeeklyCalendar
            ref={weeklyCalendarRef}
            weekBegin={weekBegin}
            setCalendarTitle={setCalendarTitle}
            updateShowTodayBtn={updateShowTodayBtn}
            initCalendarViewData={initCalendarViewData}
            base={base}
            view={view}
            controls={controls}
            worksheetInfo={worksheetInfo}
            calendarView={calendarView}
            openRecord={openRecordWithDailySchedule}
            weekOneOfDate={moment(monthDay)}
            changeMonthDay={changeMonthDay}
          />
        )}
        {schedulesPopupVisible && (
          <DailySchedule
            ref={dailyScheduleRef}
            visible={schedulesPopupVisible}
            title={dateInfo.dateStr}
            base={base}
            dailyScheduleData={dailyScheduleData}
            worksheetInfo={worksheetInfo}
            view={view}
            controls={controls}
            onClose={() => setState({ schedulesPopupVisible: false })}
            openRecord={openRecordWithDailySchedule}
          />
        )}
        <RecordInfoModal
          className="full"
          visible={!!previewRecordId}
          enablePayment={worksheetInfo.enablePayment}
          worksheetInfo={worksheetInfo}
          appId={base.appId}
          appDetail={appDetail?.detail}
          worksheetId={base.worksheetId}
          viewId={base.viewId || view.viewId}
          rowId={previewRecordId}
          sheetSwitchPermit={sheetSwitchPermit}
          canLoadSwitchRecord={false}
          onClose={() => updatePreviewRecordId('')}
          updateRow={recordUpdateCallback}
          deleteCallback={recordDeleteCallback}
          isCharge={isCharge}
        />
      </div>
    );
  }),
);

export default connect(
  (state: RootState) => ({
    ..._.pick(state.mobile, [
      'base',
      'worksheetInfo',
      'calendarView',
      'previewRecordId',
      'isCharge',
      'appDetail',
      'calenderNotScheduled',
    ]),
  }),
  dispatch =>
    bindActionCreators(
      {
        ..._.pick(actions, [
          'initCalendarViewData',
          'getCalendarData',
          'updatePreviewRecordId',
          'getNotScheduledEventList',
          'resetCalendarNotScheduled',
          'updateCalendarNotScheduled',
          'deleteCalendarNotScheduled',
        ]),
      },
      dispatch,
    ),
  null,
  { forwardRef: true },
)(Calendar);
