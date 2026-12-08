import React, { Component } from 'react';
import moment from 'moment';

/**
 * 这个组件的两个真实调用点传的全部 props（形状取自调用点本身，不在这里另立一套）：
 * - src/pages/FormExtend/utils.tsx renderLimitInfo()
 * - src/pages/PublicWorksheet/FillWorksheet.tsx 填写页
 * 两处都传 className / endTime / beforeText / afterText / arriveText；endTime 来自
 * HapApi.MD.Entity.Worksheet.PublicForm.LinkSwitchTime.endTime（声明为 string | undefined），
 * 按生成声明的写法带上显式 undefined —— exactOptionalPropertyTypes 下调用点的
 * `endTime={linkSwitchTime.endTime}` 才成立。
 */
export interface CountDownProps {
  className?: string | undefined;
  endTime?: string | undefined;
  beforeText?: string | undefined;
  afterText?: string | undefined;
  arriveText?: string | undefined;
}

/**
 * state 的真实形状：endTime 初值取 props.endTime，缺项时落成 new Date()；
 * componentDidUpdate 里 endTime 变化时直接写回 props.endTime（可能又是 undefined），
 * 之后的 func() 靠解构默认值再落成 new Date()。
 * timeStr 只在 func() 里写入 —— 首次 render 早于 componentDidMount 的 func()，
 * 那时读到的是 undefined。
 */
export interface CountDownState {
  endTime: string | Date | undefined;
  isArrive: boolean;
  timeStr?: string | undefined;
}

export default class CountDown extends Component<CountDownProps, CountDownState> {
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(props: CountDownProps) {
    super(props);
    this.state = {
      endTime: props.endTime || new Date(),
      isArrive: false,
    };
  }
  override componentDidMount() {
    this.startTimer();
  }

  override componentDidUpdate(prevProps: Readonly<CountDownProps>) {
    if (prevProps.endTime === this.props.endTime) return;
    this.stopTimer();
    this.setState({ endTime: this.props.endTime }, this.startTimer);
  }

  override componentWillUnmount() {
    this.stopTimer();
  }

  private startTimer = () => {
    if (!this.func()) this.timer = setInterval(this.func, 1000);
  };

  private stopTimer() {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  func = () => {
    const { endTime = new Date() } = this.state;

    const diffTime = moment(endTime).diff(moment());
    let durationTime = moment.duration(diffTime);
    let diffDays = moment(endTime).diff(moment(), 'days');

    const isArrive = diffTime < 0;
    if (isArrive) this.stopTimer();

    this.setState({
      timeStr: this.formatTime(diffDays, durationTime.hours(), durationTime.minutes(), durationTime.seconds()),
      isArrive,
    });
    return isArrive;
  };

  formatTime = (d: number, h: number, m: number, s: number) => {
    if (d > 0) {
      return _l('%0天%1时%2分%3秒', d, h, m, s);
    } else if (h > 0) {
      return _l('%0时%1分%2秒', h, m, s);
    } else if (m > 0) {
      return _l(`%0分%1秒`, m, s);
    } else {
      return _l(`%0秒`, s);
    }
  };

  override render() {
    const { className, beforeText, afterText, arriveText } = this.props;
    let { timeStr, isArrive } = this.state;

    return isArrive && arriveText ? (
      <span>{arriveText}</span>
    ) : (
      <React.Fragment>
        <span>{beforeText || ''}</span>
        <span className={`mLeft5 mRight5 ${className || ''}`}>{timeStr}</span>
        <span>{afterText || ''}</span>
      </React.Fragment>
    );
  }
}
