import { Component, createRef } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';
import { isWeekEndDay } from 'worksheet/views/GunterView/util';
import type { RootState } from 'src/redux/types';

let TimeCanvas = class TimeCanvas extends Component<any, any> {
  refreshTimer?: ReturnType<typeof setTimeout>;
  readonly $ref = createRef<HTMLDivElement>();
  declare debounceUpdateHeight: ReturnType<typeof _.debounce>;

  constructor(props) {
    super(props);
    this.debounceUpdateHeight = _.debounce(this.updateHeight, 500);
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (
        !_.isEqual(this.props.grouping, prevProps.grouping) ||
        this.props.withoutArrangementVisible !== prevProps.withoutArrangementVisible
      ) {
        this.updateHeight(null, this.props);
        clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(() => {
          const { chartScroll, groupingScroll } = this.props;
          chartScroll.refresh();
          groupingScroll && groupingScroll.refresh();

          chartScroll._execEvent('scroll');
        }, 0);
      }
    }
  }

  override componentDidMount() {
    this.updateHeight();
    window.addEventListener('resize', this.debounceUpdateHeight);
  }

  override componentWillUnmount() {
    window.removeEventListener('resize', this.debounceUpdateHeight);
    this.debounceUpdateHeight.cancel();
    clearTimeout(this.refreshTimer);
  }

  updateHeight = (event?, props?) => {
    const { grouping, chartScroll, groupingScroll, scrollController } = props || this.props;
    const gunterChartWrapperEl = scrollController.root?.querySelector('.gunterChartWrapper');
    const gunterGroupingScrollerEl = scrollController.root?.querySelector('.gunterGroupingScroller');
    const height =
      document.body.clientHeight - (gunterChartWrapperEl ? gunterChartWrapperEl.getBoundingClientRect().top : 0);
    const maxHeight = grouping.length ? grouping[grouping.length - 1].openCount * 32 : 0;
    const isScroll = maxHeight >= height;
    const marginBottom = 80;
    if (!this.$ref.current) return;
    this.$ref.current.style.height = `${isScroll ? maxHeight + marginBottom : height}px`;

    if (gunterGroupingScrollerEl) {
      if (isScroll) {
        gunterGroupingScrollerEl.classList.add('gunterGroupingLastMarginBottom');
      } else {
        gunterGroupingScrollerEl.classList.remove('gunterGroupingLastMarginBottom');
      }
    }

    if (event) {
      chartScroll.refresh();
      groupingScroll && groupingScroll.refresh();
    }
  };

  override render() {
    const { periodType, periodList, viewConfig } = this.props;
    return (
      <div className="timeCanvasWrapper flexRow" ref={this.$ref}>
        {periodList.map((item, index: number) => (
          <div
            key={index}
            className={cx('item', {
              Relative: item.isToday,
              weekEndDay: isWeekEndDay(item.time, periodType, viewConfig),
            })}
            style={{
              width: item.width,
            }}
          >
            {item.isToday && (
              <div
                className="today"
                style={{
                  left: item.left,
                }}
              ></div>
            )}
          </div>
        ))}
      </div>
    );
  }
};
TimeCanvas = connect((state: RootState) => ({
  ..._.pick(state.sheet.gunterView, [
    'grouping',
    'periodList',
    'periodType',
    'viewConfig',
    'withoutArrangementVisible',
  ]),
  ..._.pick(state.sheet, ['base']),
}))(withGunterScroll(TimeCanvas));
export default TimeCanvas;
