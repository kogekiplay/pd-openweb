import { Component, createRef, Fragment } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { PERIOD_TYPE } from 'worksheet/views/GunterView/config';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';

const AxisLabel = styled.div`
  font-size: var(--font-md);
  font-weight: 500;
  white-space: nowrap;
  background: var(--color-background-primary);
`;
const YearLabel = styled.div`
  position: absolute;
  left: 0;
  font-size: var(--font-md);
  font-weight: 500;
`;
const paddingLeft = 15;
const isGunterExport = location.href.includes('gunterExport');
let MajorAxisLabel = class MajorAxisLabel extends Component<any, any> {
  declare state: Readonly<{ reset: boolean; isyear: boolean } & Record<string, any>>;
  declare $axisRef: ReturnType<typeof createRef<HTMLDivElement>>;
  declare $yearRef: ReturnType<typeof createRef<HTMLDivElement>>;

  declare yearLabelWidth: number;

  constructor(props: any) {
    super(props);
    this.state = {
      isyear: false,
      reset: true,
    };
    this.$axisRef = /*#__PURE__*/ (createRef as (initialValue: null) => ReturnType<typeof createRef<HTMLDivElement>>)(null);
    this.$yearRef = /*#__PURE__*/ (createRef as (initialValue: null) => ReturnType<typeof createRef<HTMLDivElement>>)(null);
    this.yearLabelWidth = 0;
  }

  override componentDidMount() {
    const { chartScroll } = this.props;

    if (!isGunterExport) {
      chartScroll.on('scroll', this.onScroll);
      this.setState({
        reset: true,
      });
    }

    this.yearLabelWidth = (_.get(this.$yearRef, 'current.offsetWidth') || 52) - paddingLeft;
  }

  override componentWillUnmount() {
    const { chartScroll } = this.props;
    chartScroll.off('scroll', this.onScroll);
  }

  onScroll = () => {
    const { item, periodType, chartScroll } = this.props;
    const [, m] = item.time.split('-');
    const yearVisible = [PERIOD_TYPE.day, PERIOD_TYPE.week].includes(periodType) && !isGunterExport;
    const scrollLeft = Math.abs(chartScroll.x - paddingLeft) + (yearVisible ? this.yearLabelWidth : 0);
    const currentEl = this.$axisRef.current!;
    const { offsetLeft, offsetWidth } = currentEl;

    if (scrollLeft >= offsetLeft && scrollLeft <= offsetLeft + offsetWidth) {
      this.setState({
        reset: true,
        isyear: false,
      });
      const value = scrollLeft - offsetLeft;
      currentEl.style.textIndent = `${value}px`;
    } else if (this.state.reset) {
      this.setState({
        isyear: m === '01',
      });
      currentEl.style.textIndent = null as unknown as string;
      this.setState({
        reset: false,
      });
    } else {
      this.setState({
        isyear: m === '01',
      });
    }
  };

  renderYearLabel() {
    const { item, chartScroll } = this.props;
    const [y] = item.time.split('-');

    if (this.state.reset) {
      const left = Math.abs(chartScroll.x);
      return (
        <YearLabel
          ref={this.$yearRef}
          style={{
            paddingLeft,
            transform: `translateX(${left}px)`,
          }}
        >{`${y}-`}</YearLabel>
      );
    } else {
      return null;
    }
  }

  renderName() {
    const { item, periodType } = this.props;
    const [, m] = item.time.split('-');

    if (this.state.isyear || ![PERIOD_TYPE.day, PERIOD_TYPE.week].includes(periodType) || isGunterExport) {
      return item.time;
    }

    return m;
  }

  override render() {
    const { item, periodType } = this.props;
    return (
      <Fragment>
        {[PERIOD_TYPE.day, PERIOD_TYPE.week].includes(periodType) && !isGunterExport && this.renderYearLabel()}
        <AxisLabel
          ref={this.$axisRef}
          style={{
            width: item.width,
          }}
        >
          {this.renderName()}
        </AxisLabel>
      </Fragment>
    );
  }
};
MajorAxisLabel = withGunterScroll(MajorAxisLabel) as unknown as typeof MajorAxisLabel;
export default MajorAxisLabel;
