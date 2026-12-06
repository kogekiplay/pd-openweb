import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import * as actions from 'worksheet/redux/actions/gunterview';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';
import type { RootState } from 'src/redux/types';

const TodayWrapper = styled.div`
  position: absolute;
  bottom: 5px;
  color: var(--color-white);
  padding: 1px 5px;
  border-radius: var(--radius-sm);
  background-color: var(--color-primary);
  &.left {
    left: 5px;
  }
  &.right {
    right: 5px;
  }
`;
type TodayGunterView = {
  viewConfig: { onlyWorkDay?: boolean; dayOff: number[] };
  chartScroll: { on(event: string, callback: () => void): void; off(event: string, callback: () => void): void; x: number; wrapperWidth: number };
  periodList: { time: string }[];
};
type TodayProps = { gunterView: TodayGunterView; scrollController: { root?: HTMLElement }; refreshGunterView: () => void };

let Today = class Today extends Component<any, any> {
  declare debounceScroll: _.DebouncedFunc<() => void>;

  constructor(props: { [key: string]: unknown; gunterView?: object }) {
    super(props);
    const { onlyWorkDay, dayOff } = (props as TodayProps).gunterView.viewConfig;
    this.state = {
      disable: onlyWorkDay ? dayOff.includes(moment().days()) : false,
      todayVisible: false,
      direction: 'left',
    };
    this.debounceScroll = _.debounce(this.handleScroll, 500);
  }

  override componentDidMount() {
    const { chartScroll } = (this.props as TodayProps).gunterView;
    chartScroll.on('scroll', this.debounceScroll);
  }

  override componentWillUnmount() {
    const { chartScroll } = (this.props as TodayProps).gunterView;
    chartScroll.off('scroll', this.debounceScroll);
    this.debounceScroll.cancel();
  }

  override componentDidUpdate(prevProps: Record<string, unknown>) {
    if (!shallowEqual(prevProps, this.props)) {
      const { gunterView } = this.props;
      const { onlyWorkDay, dayOff } = gunterView.viewConfig;
      this.setState({
        disable: onlyWorkDay ? dayOff.includes(moment().days()) : false,
      });
    }
  }

  handleScroll = () => {
    const { gunterView } = this.props;
    const { chartScroll, periodList } = gunterView;
    const todayEl = (this.props as TodayProps).scrollController.root?.querySelector<HTMLElement>('.gunterChart .today');

    if (todayEl) {
      const parentNode = todayEl.parentNode as HTMLElement;
      const offsetLeft = parentNode.offsetLeft + todayEl.offsetLeft;
      const scrollLeft = Math.abs(chartScroll.x);
      const isLeft = scrollLeft >= offsetLeft;
      const isRight = scrollLeft <= Math.abs(chartScroll.wrapperWidth - offsetLeft);

      if (isLeft || isRight) {
        this.setState({
          todayVisible: true,
          direction: isLeft ? 'left' : 'right',
        });
      } else {
        this.setState({
          todayVisible: false,
        });
      }
    } else {
      const today = moment().format('YYYY-MM-DD');
      const start = periodList[0];
      const end = periodList[periodList.length - 1];

      if (end && moment(today).isBefore(end.time)) {
        this.setState({
          direction: 'left',
        });
      }

      if (start && moment(today).isAfter(start.time)) {
        this.setState({
          direction: 'right',
        });
      }

      this.setState({
        todayVisible: true,
      });
    }
  };
  handleGoToday = () => {
    const { todayVisible } = this.state;

    if (todayVisible) {
      this.setState({
        todayVisible: false,
      });
      (this.props as TodayProps).refreshGunterView();
    }
  };

  override render() {
    const { todayVisible, disable, direction } = this.state;
    return (
      todayVisible &&
      !disable && (
        <TodayWrapper className={cx('pointer', direction)} onClick={this.handleGoToday}>
          {_l('今天')}
        </TodayWrapper>
      )
    );
  }
};
Today = connect(
  (state: RootState) => ({ ..._.pick(state.sheet, ['gunterView', 'base']) }),
  dispatch => bindActionCreators(actions, dispatch),
)(withGunterScroll(Today, { nested: true })) as unknown as typeof Today;
export default Today;
