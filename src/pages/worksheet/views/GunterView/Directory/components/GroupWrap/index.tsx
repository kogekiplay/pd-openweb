import { Component, createRef } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Skeleton } from 'ming-ui';
import * as actions from 'worksheet/redux/actions/gunterview';
import GunterScroll from 'worksheet/views/GunterView/components/GunterScroll';
import { isChartScrollLocked, setChartScrollLock, setGroupingScrollLock } from 'worksheet/views/GunterView/scrollState';
import {
  EMPTY_UNGROUPED_GUNTER_GROUP,
  getGunterScrollerHeight,
  getGunterVisibleRange,
  getVisibleGunterGroups,
  isSameGunterVisibleRange,
} from 'worksheet/views/GunterView/virtual';
import type { RootState } from 'src/redux/types';
import GroupItem from '../GroupItem';

const isGunterExport = location.href.includes('gunterExport');

const getColumnWidth = (widthConfig: Record<number, number> = {}, index: number, defaultWidth: number) => {
  const value = widthConfig[index];
  return Number.isFinite(value) ? value : defaultWidth;
};

const getDirectoryContentWidth = (widthConfig: Record<number, number> = {}, viewConfig: Record<string, any> = {}) => {
  const displayControls = viewConfig.displayControls || [];
  const defaultTitleWidth = 200;
  const defaultFieldWidth = 100;
  const operateWidth = 20;
  const dayCountWidth = 60;
  const startIndex = displayControls.length + 1;
  const endIndex = displayControls.length + 2;
  const displayControlsWidth = displayControls.reduce((total: number, _control: unknown, index: number) => {
    return total + getColumnWidth(widthConfig, index + 1, defaultFieldWidth);
  }, 0);
  return (
    operateWidth +
    getColumnWidth(widthConfig, 0, defaultTitleWidth) +
    displayControlsWidth +
    getColumnWidth(widthConfig, startIndex, defaultFieldWidth) +
    getColumnWidth(widthConfig, endIndex, defaultFieldWidth) +
    dayCountWidth
  );
};

const GroupingTotalWrapper = styled.div`
  height: 100%;
  pointer-events: none;
  .item {
    height: 32px;
    justify-content: flex-end;
    padding-right: var(--space-5);
    position: absolute;
    right: 0;
  }
`;
let GroupWrap = class GroupWrap extends Component<any, any> {
  declare $groupingWrapperRef: any;
  constructor(props) {
    super(props);
    this.$groupingWrapperRef = createRef(null);
    this.state = {
      groupingScrollX: 0,
      visibleRange: getGunterVisibleRange(null, props.grouping),
    };
  }

  override componentDidMount() {
    const scroll = new GunterScroll(this.$groupingWrapperRef.current, {
      scrollX: true,
      scrollY: true,
      mouseWheelScrollsHorizontally: false,
      freeScroll: true,
      scrollbars: true,
      mouseWheel: true,
      bounce: false,
      momentum: false,
      disablePointer: true,
      interactiveScrollbars: true,
      probeType: 2,
    });
    setGroupingScrollLock(true);
    scroll.on('scroll', this.linkageScroll);
    scroll.on('scrollStart', () => {
      setGroupingScrollLock(true);
      setChartScrollLock(false);
    });
    scroll.on('scrollEnd', () => {
      setGroupingScrollLock(false);
      setChartScrollLock(true);
    });
    this.props.updateGroupingScroll(scroll);
    this.updateScrollState(scroll);
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.loading !== prevProps.loading || !_.isEqual(this.props.widthConfig, prevProps.widthConfig)) {
        setTimeout(() => {
          this.props.groupingScroll && this.props.groupingScroll.refresh();
          this.handleUpdateWidth(this.props);
          this.updateScrollState();
        }, 100);
      }
      if (this.props.grouping !== prevProps.grouping) {
        setTimeout(() => {
          this.props.groupingScroll && this.props.groupingScroll.refresh();
          this.updateScrollState();
        }, 0);
      }
    }
  }

  override componentWillUnmount() {
    const { groupingScroll } = this.props;

    if (groupingScroll) {
      groupingScroll.off('scroll', this.linkageScroll);
      groupingScroll.destroy();
      this.props.updateGroupingScroll(null);
    }
  }

  linkageScroll = () => {
    const { groupingScroll, chartScroll } = this.props;
    if (!groupingScroll) {
      return;
    }
    this.updateScrollState(groupingScroll);
    if (isChartScrollLocked()) {
      return;
    }
    this.handleUpdateX(groupingScroll.x);
    chartScroll.scrollTo(chartScroll.x, groupingScroll.y);

    chartScroll._execEvent('scroll');
  };
  updateScrollState = (scroll?: any) => {
    const { grouping, groupingScroll, viewConfig } = this.props;
    const currentScroll = scroll || groupingScroll;
    const includeAddRow = _.isEmpty(viewConfig?.viewControl);
    const visibleRange = getGunterVisibleRange(currentScroll, grouping, undefined, includeAddRow);
    const groupingScrollX = Math.abs((currentScroll && currentScroll.x) || 0);
    const state: Record<string, any> = {};
    if (this.state.groupingScrollX !== groupingScrollX) {
      state.groupingScrollX = groupingScrollX;
    }
    if (!isSameGunterVisibleRange(this.state.visibleRange, visibleRange)) {
      state.visibleRange = visibleRange;
    }
    if (!_.isEmpty(state)) {
      this.setState(state);
    }
  };
  handleUpdateWidth = props => {
    const { base, groupingScroll } = props || this.props;
    const controlHeader = document.querySelector<HTMLElement>(`.gunterView-${base.viewId} .groupingControlHeader`);

    if (controlHeader) {
      this.handleUpdateX(groupingScroll.x);
      controlHeader.style.width = `${groupingScroll.scrollerWidth}px`;
      controlHeader.classList.remove('hide');
    }
  };
  handleUpdateX = x => {
    const { base } = this.props;
    const controlHeader = document.querySelector<HTMLElement>(`.gunterView-${base.viewId} .groupingControlHeader`);

    if (controlHeader) {
      controlHeader.style.transform = `translateX(${x}px)`;
    }
  };

  renderGroupingTotal() {
    const { grouping } = this.props;
    return (
      <GroupingTotalWrapper className="Relative">
        {grouping.map((item, index: number) => (
          <div
            key={index} // style={{ top: index ? (grouping[index - 1].openCount * 32) : 0 }}
            style={{
              top: index ? (item.openCount - (item.subVisible ? item.rows.length : 0) - 1) * 32 : 0,
            }}
            className="valignWrapper item textTertiary"
          >
            <span>{item.totalNum}</span>
            {/*<Icon icon="custom_add_circle" />*/}
          </div>
        ))}
      </GroupingTotalWrapper>
    );
  }

  renderLoading() {
    return (
      <div className="Relative">
        <Skeleton
          style={{
            flex: 1,
          }}
          direction="column"
          widths={['30%', '40%', '90%', '60%']}
          active
          itemStyle={{
            marginBottom: '10px',
          }}
        />
        <Skeleton
          style={{
            flex: 1,
          }}
          direction="column"
          widths={['30%', '40%', '90%', '60%']}
          active
          itemStyle={{
            marginBottom: '10px',
          }}
        />
      </div>
    );
  }

  renderContent() {
    const { groupingScrollX, visibleRange } = this.state;
    const { width, grouping, widthConfig, viewConfig, withoutArrangementVisible } = this.props;
    if (isGunterExport) {
      const exportGroups =
        grouping.length === 0 && _.isEmpty(viewConfig?.viewControl) ? [EMPTY_UNGROUPED_GUNTER_GROUP] : grouping;
      return (
        <div>
          {exportGroups.map(item => (
            <GroupItem
              key={item.key}
              group={item}
              width={width + groupingScrollX}
              widthConfig={widthConfig}
              onUpdateHeaderWidth={this.handleUpdateWidth}
            />
          ))}
        </div>
      );
    }
    const includeAddRow = _.isEmpty(viewConfig?.viewControl);
    const visibleGroups = getVisibleGunterGroups(grouping, visibleRange, withoutArrangementVisible, includeAddRow);
    const scrollerHeight = getGunterScrollerHeight(
      grouping,
      this.$groupingWrapperRef.current ? this.$groupingWrapperRef.current.clientHeight : 0,
      includeAddRow,
    );
    const scrollerWidth = Math.max(width || 0, getDirectoryContentWidth(widthConfig, viewConfig));
    return (
      <div
        className="gunterVirtualRows"
        style={{
          height: scrollerHeight,
          width: scrollerWidth,
        }}
      >
        {visibleGroups.map(item => (
          <GroupItem
            key={item.group.key}
            group={item.group}
            groupRowVisible={item.groupVisible}
            addRowVisible={item.addRowVisible}
            visibleRows={item.rows}
            visibleRange={visibleRange}
            virtual
            width={width + groupingScrollX}
            widthConfig={widthConfig}
            onUpdateHeaderWidth={this.handleUpdateWidth}
          />
        ))}
      </div>
    );
  }

  override render() {
    const { loading } = this.props;
    return (
      <div className="flex Relative overflowHidden">
        <div className="gunterGroupingWrapper" ref={this.$groupingWrapperRef}>
          <div
            className={cx('gunterGroupingScroller', {
              w100: loading,
            })}
          >
            {loading ? this.renderLoading() : this.renderContent()}
          </div>
        </div>
      </div>
    );
  }
};
GroupWrap = connect(
  (state: RootState) => ({
    ..._.pick(state.sheet.gunterView, [
      'loading',
      'grouping',
      'groupingScroll',
      'chartScroll',
      'viewConfig',
      'withoutArrangementVisible',
    ]),
  }),
  dispatch => bindActionCreators(actions, dispatch),
)(GroupWrap);
export default GroupWrap;
