import { Component } from 'react';
import cx from 'classnames';
import moment from 'moment';
import CheckBox from 'ming-ui/components/Checkbox';
import ClickAway from 'ming-ui/components/ClickAway';
import DatePicker from 'ming-ui/components/DatePicker';
import Icon from 'ming-ui/components/Icon';
import type { DateTimeRangeProps } from 'ming-ui/components/NewDateTimePicker/types';
import { formatRecur, formatShowTime } from '../../common';
import RepeatBox from './RepeatBox';

const RangePicker = DatePicker.RangePicker;
const UnwrappedEditBlock = class EditBlock extends (Component as unknown as new (
  props?: Record<string, ApiPayload>,
) => Component<any, any>) {
  declare box: HTMLDivElement | null | undefined;

  constructor() {
    super();
    this.state = {
      unSelected: false,
    };
  }

  handleDateChange(selectValue: readonly [moment.Moment, moment.Moment]) {
    const {
      calendar: { allDay },
      change,
    } = this.props;
    const [startTime, endTime] = selectValue;

    if (allDay) {
      startTime.startOf('day');
      endTime.endOf('day');
    }

    this.setState(
      {
        unSelected: false,
      },
      () => {
        change({
          start: startTime.format('YYYY-MM-DD HH:mm'),
          end: endTime.format('YYYY-MM-DD HH:mm'),
        });
      },
    );
  }

  renderResult() {
    const { unSelected } = this.state;

    if (unSelected) {
      return <span className="editWrapper">{_l('请选择')}</span>;
    } else {
      const {
        calendar: { start, end, allDay },
      } = this.props;
      const format = allDay ? 'YYYY-MM-DD (ddd)' : 'YYYY-MM-DD (ddd) HH:mm';
      return (
        <span className="editWrapper">
          {moment(start).format(format)}
          <span className="mLeft5 mRight5">{_l('至')}</span>
          {moment(end).format(format)}
        </span>
      );
    }
  }

  override render() {
    const {
      calendar: { start, allDay, end, isChildCalendar },
      change,
    } = this.props;
    const { unSelected } = this.state;
    const rangePickerProps: DateTimeRangeProps = {
      offset: {
        left: -48,
        top: 5,
      },
      popupParentNode: () => this.box,
      selectedValue: unSelected ? [] : [moment(start), moment(end)],
      timePicker: !allDay,
      onOk: selectValue => {
        this.handleDateChange(selectValue);
      },
      onClear: () => {
        this.setState({
          unSelected: true,
        });
      },
      autoFillEndTime: 1,
    };
    return (
      <div className="calLine pTop5 pBottom5">
        <div
          className="Relative"
          ref={el => {
            this.box = el;
          }}
        >
          <RangePicker {...rangePickerProps}>{this.renderResult()}</RangePicker>
        </div>

        <div className="LineHeight30">
          <span className="formLabel">{_l('全天:')}</span>
          <div className="FormControl TxtMiddle">
            <CheckBox
              checked={allDay}
              onClick={(checked: boolean) => {
                change({
                  allDay: !checked,
                });
              }}
              className="TxtMiddle"
            />
          </div>
        </div>
        {!isChildCalendar ? <RepeatBox {...this.props} /> : null}
      </div>
    );
  }
};
const EditBlock = ClickAway.wrap(UnwrappedEditBlock);
export interface CalendarDateState {
  isEditing: boolean;
}

export default class CalendarDate extends Component<any, CalendarDateState> {
  declare elem: HTMLDivElement | null | undefined;

  constructor(props: Record<string, ApiPayload>) {
    super(props);
    this.state = {
      isEditing: false,
    };
  }

  override getSnapshotBeforeUpdate() {
    if (!this.elem) return null;
    return $(this.elem).height();
  }

  override componentDidUpdate(_prevProps: unknown, _prevState: unknown, prevHeight: number) {
    if (!this.elem || prevHeight === null) return;
    var $elem = $(this.elem);
    var height = prevHeight;
    this.elem.style.height = 'auto';

    var _newHeight = $elem.height();

    if (_newHeight !== height) {
      $elem.height(height);
      $elem.width();
      $elem
        .height(_newHeight!)
        .addClass('overflowHidden')
        .one('transitionend', function () {
          $elem.removeClass('overflowHidden');
        });
    }
  }

  handleClick() {
    const {
      calendar: { editable },
    } = this.props;

    if (typeof window.getSelection === 'function') {
      const selectText = window.getSelection()!.toString();
      if (selectText) return false;
    }

    if (editable && !this.state.isEditing) {
      this.setState({
        isEditing: true,
      });
    }
    return undefined;
  }

  renderShowBlock() {
    const { calendar } = this.props;
    // formatRecur 在「不重复 / 频率为无」时返回 false：那种情况不显示这一行（原先会显示成「重复：false」）
    const recurText = calendar.isRecur && !calendar.isChildCalendar ? formatRecur(calendar) : false;
    return (
      <div onClick={this.handleClick.bind(this)} className="pTop5 pBottom5 w100">
        <div className="calLine">{formatShowTime(calendar)}</div>
        {recurText ? <div className="calLine">{_l('重复：%0', recurText)}</div> : null}
      </div>
    );
  }

  renderEditBlock() {
    return (
      <EditBlock
        {...this.props}
        onClickAway={() =>
          this.setState({
            isEditing: false,
          })
        }
        specialFilter={target => {
          const $el = $(target);
          return $el.closest('.warpDatePicker').length || $el.closest('.ui-timepicker-list').length;
        }}
      />
    );
  }

  override render() {
    const { isEditing } = this.state;
    return (
      <div
        className={cx('calendarDate calRow', {
          isEditing,
        })}
        ref={elem => {
          this.elem = elem;
        }}
      >
        <Icon icon={'bellSchedule'} className="Font19 calIcon" />
        {isEditing ? this.renderEditBlock() : this.renderShowBlock()}
      </div>
    );
  }
}
