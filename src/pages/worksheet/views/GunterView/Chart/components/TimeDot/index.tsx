import { Component } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import * as actions from 'worksheet/redux/actions/gunterview';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';
import type { RootState } from 'src/redux/types';

const TimeDotWrapper = styled.div`
  position: relative;
  z-index: 1;
`;
const DotWrapper = styled.div`
  position: absolute;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  cursor: pointer;
  z-index: 1;
  background-color: var(--color-primary);
`;
const lineHeight = 32;
const rowDotHeight = 10;

interface TimeRow {
  rowid: string;
  startTime: string;
  endTime: string;
  color?: string | undefined;
  left: number;
  right: number;
  width: number;
  diff: number;
}
interface TimeGroup {
  subVisible?: boolean | undefined;
  hide?: boolean | undefined;
  groupingIndex: number;
  rows: TimeRow[];
}
interface MonitorTimeDotProps {
  row: TimeRow;
  top: number;
  onPositionRow: (time: string) => void;
  chartScroll: {
    x: number;
    wrapperWidth: number;
    on(event: 'scroll', listener: () => void): void;
    off(event: 'scroll', listener: () => void): void;
  };
}

const MonitorTimeDot = withGunterScroll(class MonitorTimeDot extends Component<
  MonitorTimeDotProps,
  { position: { left?: number; right?: number } }
> {
  constructor(props: MonitorTimeDotProps) {
    super(props);
    this.state = {
      position: {},
    };
  }

  override componentDidMount() {
    const { chartScroll } = this.props;
    chartScroll.on('scroll', this.handleScroll);
  }

  override componentWillUnmount() {
    const { chartScroll } = this.props;
    chartScroll.off('scroll', this.handleScroll);
  }

  handleScroll = () => {
    const { row, chartScroll } = this.props;
    const { left, width } = row;
    const x = Math.abs(chartScroll.x);

    if (left + width <= x) {
      this.setState({
        position: {
          left: 10,
        },
      });
      return;
    }

    if (left >= x + chartScroll.wrapperWidth) {
      this.setState({
        position: {
          right: 10,
        },
      });
      return;
    }

    this.setState({
      position: {},
    });
  };

  override render() {
    const { position } = this.state;
    const { top, row, onPositionRow } = this.props;
    return (
      !_.isEmpty(position) && (
        <DotWrapper
          style={{
            top,
            ...position,
            backgroundColor: row.color,
          }}
          onClick={() => {
            const { position } = this.state;

            if (position.left) {
              onPositionRow(row.endTime);
            }

            if (position.right) {
              onPositionRow(row.startTime);
            }
          }}
        />
      )
    );
  }
});

interface TimeDotProps {
  gunterView: { grouping: TimeGroup[]; withoutArrangementVisible?: boolean | undefined };
  refreshGunterView: (time: string) => unknown;
}

class TimeDot extends Component<TimeDotProps> {
  constructor(props: TimeDotProps) {
    super(props);
  }

  handlePositionRow = (time: string) => {
    this.props['refreshGunterView'](time);
  };

  renderRow(row: TimeRow, index: number) {
    const { left, right, width } = row;
    const top = index * lineHeight + (lineHeight / 2 - rowDotHeight / 2);

    if (_.isEmpty(row.startTime) || _.isEmpty(row.endTime) || moment(row.startTime).isAfter(row.endTime)) {
      return null;
    }

    if (right === 0) {
      return (
        <DotWrapper
          key={row.rowid}
          style={{
            top,
            right: 10,
            backgroundColor: row.color,
          }}
          onClick={() => {
            this.handlePositionRow(row.startTime);
          }}
        />
      );
    }

    if (left === 0 && width === 0) {
      return (
        <DotWrapper
          key={row.rowid}
          style={{
            top,
            left: 10,
            backgroundColor: row.color,
          }}
          onClick={() => {
            this.handlePositionRow(row.endTime);
          }}
        />
      );
    }

    return <MonitorTimeDot key={row.rowid} row={row} top={top} onPositionRow={this.handlePositionRow} />;
  }

  renderGroupingItem(item: TimeGroup) {
    const { withoutArrangementVisible } = this.props['gunterView'];
    return (
      item.subVisible &&
      item.rows
        .filter(item => (withoutArrangementVisible ? true : item.diff > 0))
        .map((row, index: number) => this.renderRow(row, item.hide ? index : item.groupingIndex + index + 1))
    );
  }

  override render() {
    const { grouping } = this.props['gunterView'];
    return (
      <TimeDotWrapper className="timeDotWrapper">{grouping.map(item => this.renderGroupingItem(item))}</TimeDotWrapper>
    );
  }
}
export default connect(
  (state: RootState) => ({ ..._.pick(state.sheet, ['gunterView']) }) as Pick<TimeDotProps, 'gunterView'>,
  dispatch => bindActionCreators(actions, dispatch),
)(TimeDot);
