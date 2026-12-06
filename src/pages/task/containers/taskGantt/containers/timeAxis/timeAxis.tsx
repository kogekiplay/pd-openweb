import { Component } from 'react';
import { connect } from 'react-redux';
import moment from 'moment';
import type { RootState } from 'src/redux/types';
import config from '../../config/config';
import utils from '../../utils/utils';
import './timeAxis.less';

interface TimePeriod<T> {
  month: string;
  year: string;
  dateList: T[];
}

type TimeAxisProps = Pick<RootState['task'], 'stateConfig' | 'timeAxisSource'>;
type CurrentView = Parameters<typeof utils.singleTableWidth>[0];
type FilterWeekend = Parameters<typeof utils.singleTableWidth>[1];

class TimeAxis extends Component<TimeAxisProps> {
  declare currentYear: number;

  constructor(props: TimeAxisProps) {
    super(props);
    this.currentYear = moment().isoWeekYear();
  }

  override componentDidUpdate() {
    utils.syncUpdateScroll();
  }

  getYearCount(dateList: string[], currentView: CurrentView, filterWeekend: FilterWeekend) {
    return dateList.reduce((count, item) => {
      count += utils.singleTableWidth(currentView, filterWeekend, item)!;
      return count;
    }, 0);
  }

  adjustYear(time: string) {
    return (this.currentYear as string | number) == time.split('-')[0]
      ? moment(new Date(time.split('-').concat([1 as unknown as string]) as unknown as string)).format('MMM')
      : time.replace('-', '.');
  }

  getScrollValue() {
    return ($('.ganttMain .timeBarContainer').scrollLeft() || 0) * -1;
  }

  renderDays(currentView: CurrentView, timeAxisSource: TimePeriod<string>[]) {
    const filterWeekend = this.props.stateConfig.filterWeekend;
    const width = utils.singleTableWidth(currentView);
    const dayStyle = { width };
    const translateX = `translateX(${this.getScrollValue()}px)`;

    return (
      <div className="timeAxisContent">
        <div
          className="timeAxisContentScroll"
          style={{ width: utils.getViewSumWidth(currentView, timeAxisSource, filterWeekend), transform: translateX }}
        >
          <div className="timeAxisMonthsWrapper">
            {timeAxisSource.map((item, index: number) => (
              <div className="timeAxisMonths" style={{ width: width! * item.dateList.length }} key={index}>
                {this.adjustYear(item.month)}
              </div>
            ))}
          </div>
          <div className="timeAxisDaysWrapper">
            {timeAxisSource.map((item, index: number) => (
              <div className="timeAxisDays" key={index}>
                {item.dateList.map((day, dayIndex) => (
                  <div className="timeAxisDay" style={dayStyle} key={dayIndex}>
                    <span>{moment(day).format('DD')}</span>
                    <span>{moment(day).format('dd')}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  renderWeeks(currentView: CurrentView, timeAxisSource: TimePeriod<string[]>[]) {
    const filterWeekend = this.props.stateConfig.filterWeekend;
    const width = utils.singleTableWidth(currentView, filterWeekend);
    const dayStyle = { width };

    return (
      <div className="timeAxisContent">
        <div
          className="timeAxisContentScroll"
          style={{ width: utils.getViewSumWidth(currentView, timeAxisSource, filterWeekend) }}
        >
          <div className="timeAxisMonthsWrapper">
            {timeAxisSource.map((item, index: number) => (
              <div className="timeAxisMonths" style={{ width: width! * item.dateList.length }} key={index}>
                {this.adjustYear(item.month)}
              </div>
            ))}
          </div>
          <div className="timeAxisDaysWrapper">
            {timeAxisSource.map((item, index: number) => (
              <div className="timeAxisDays" key={index}>
                {item.dateList.map((day, dayIndex) => (
                  <div className="timeAxisDay" style={dayStyle} key={dayIndex}>
                    <span>{`${moment(day[0]).format('DD')}~${moment(day[day.length - 1]).format('Do')}`}</span>
                    <span>{`${moment(day[0]).isoWeek()}${_l('周')}`}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  renderMonths(currentView: CurrentView, timeAxisSource: TimePeriod<string>[]) {
    const filterWeekend = this.props.stateConfig.filterWeekend;
    const translateX = `translateX(${this.getScrollValue()}px)`;

    return (
      <div className="timeAxisContent">
        <div
          className="timeAxisContentScroll"
          style={{ width: utils.getViewSumWidth(currentView, timeAxisSource, filterWeekend), transform: translateX }}
        >
          <div className="timeAxisMonthsWrapper">
            {timeAxisSource.map((item, index: number) => (
              <div
                className="timeAxisMonths"
                style={{ width: this.getYearCount(item.dateList, currentView, filterWeekend) }}
                key={index}
              >
                {item.year}
              </div>
            ))}
          </div>
          <div className="timeAxisDaysWrapper">
            {timeAxisSource.map((item, index: number) => (
              <div className="timeAxisDays" key={index}>
                {item.dateList.map((month, dayIndex) => (
                  <div
                    className="timeAxisDay"
                    style={{ width: utils.singleTableWidth(currentView, filterWeekend, month) }}
                    key={dayIndex}
                  >
                    <span>{moment(month).format('MMM')}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  override render() {
    const { stateConfig, timeAxisSource } = this.props;
    const { currentView } = stateConfig;

    return (
      <div className="timeAxis">
        {currentView === config.VIEWTYPE.DAY ? this.renderDays(currentView, timeAxisSource) : undefined}
        {currentView === config.VIEWTYPE.WEEK ? this.renderWeeks(currentView, timeAxisSource) : undefined}
        {currentView === config.VIEWTYPE.MONTH ? this.renderMonths(currentView, timeAxisSource) : undefined}
      </div>
    );
  }
}

export default connect((state: RootState) => {
  const { stateConfig, timeAxisSource } = state.task;

  return {
    stateConfig,
    timeAxisSource,
  };
})(TimeAxis);
