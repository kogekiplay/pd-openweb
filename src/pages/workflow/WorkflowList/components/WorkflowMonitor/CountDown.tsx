import { Component } from 'react';
import moment from 'moment';

interface CountDownProps {
  endDate?: moment.MomentInput;
}
interface CountDownState {
  endDate?: moment.MomentInput;
  timeStr?: string | undefined;
}

export default class CountDown extends Component<CountDownProps, CountDownState> {
  declare interval: NodeJS.Timeout | null;

  constructor(props: CountDownProps) {
    super(props);
    this.state = {
      endDate: props.endDate || new Date(),
    };
    this.interval = null;
  }

  override componentDidMount() {
    this.func();
    this.startTimer();
  }

  override componentDidUpdate(prevProps: CountDownProps) {
    if (prevProps.endDate !== this.props.endDate) {
      this.setState(
        {
          endDate: this.props.endDate,
        },
        () => {
          this.func();
          this.startTimer();
        },
      );
    }
  }

  override componentWillUnmount() {
    this.clearTimer();
  }

  startTimer = () => {
    this.clearTimer();
    this.interval = setInterval(() => {
      this.func();
    }, 60000);
  };

  clearTimer = () => {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  };

  // 时间转换成毫秒数
  getMillsecond = (date: moment.MomentInput) => {
    return moment(date).valueOf();
  };

  func = () => {
    const { endDate = new Date() } = this.state;
    let startDate = new Date();
    let diffValue = this.getMillsecond(endDate) - this.getMillsecond(startDate);

    if (diffValue < 0) {
      this.clearTimer();
    }

    let s = Math.floor((diffValue / 1000) % 60);
    let m = Math.floor((diffValue / 1000 / 60) % 60);
    let h = Math.floor((diffValue / 1000 / 60 / 60) % 60);
    let d = Math.floor(h / 24);
    this.setState({ timeStr: this.formatValue(d, h, m, s) });
  };

  formatValue = (d: number, h: number, m: number, s: number) => {
    if (d > 0) {
      return _l('%0天%1时%2分', d, h, m);
    } else if (h > 0 && !m) {
      return _l('%0小时', h);
    } else if (h > 0 && m > 0) {
      return _l(`%0小时%1分钟`, h, m);
    } else if (m > 0) {
      return _l(`%0分钟`, m);
    } else if (s < 0) {
      return undefined;
    } else {
      return _l('1分钟');
    }
  };
  override render() {
    let { timeStr } = this.state;
    return (
      <span>
        {timeStr}
        {_l('后恢复')}
      </span>
    );
  }
}
