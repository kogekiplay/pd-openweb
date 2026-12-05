import { Component, createRef, Fragment, useMemo } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, Skeleton } from 'ming-ui';
import useButtonStatusOfRows from 'worksheet/hooks/useButtonStatusOfRows';
import * as actions from 'worksheet/redux/actions/gunterview';
import GunterScroll from 'worksheet/views/GunterView/components/GunterScroll';
import { getGunterVisibleRange, isSameGunterVisibleRange } from 'worksheet/views/GunterView/virtual';
import type { GunterVisibleRange } from 'worksheet/views/GunterView/virtual';
import type { RootState } from 'src/redux/types';
import {
  filterButtonBySheetSwitchPermit,
  getSheetOperateButtonIds,
  getSheetOperatesButtons,
} from 'src/utils/worksheet';
import { withGunterScroll } from '../scrollContext';
import Header from './components/Header';
import SpeedCreateTime from './components/SpeedCreateTime';
import TimeBlock from './components/TimeBlock';
import TimeCanvas from './components/TimeCanvas';
import TimeDot from './components/TimeDot';
import ToolBar from './components/ToolBar';
import './index.less';

const isGunterExport = location.href.includes('gunterExport');

export interface GunterChartState {
  loading: boolean;
  visibleRange: GunterVisibleRange;
}

class GunterChart extends Component<any, GunterChartState> {
  private scroll?: GunterScroll;
  private uninstallScroll?: () => void;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  private afterRender = (callback: () => void) => {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      callback();
    }, 0);
    this.timers.add(timer);
  };

  debounceUpdateVisibleRange: _.DebouncedFunc<() => void>;

  constructor(props) {
    super(props);
    this.state = {
      loading: false,
      visibleRange: getGunterVisibleRange(null, props.gunterView.grouping),
    };
    this.$ref = createRef(null);
    this.debounceUpdateVisibleRange = _.debounce(() => this.updateVisibleRange(), 100);
  }
  override componentDidMount() {
    const { isMobile, scrollController } = this.props;
    const scroll = new GunterScroll(this.$ref.current, {
      scrollX: true,
      scrollY: true,
      mouseWheelScrollsHorizontally: false,
      freeScroll: true,
      scrollbars: true,
      mouseWheel: true,
      bounce: false,
      momentum: false,
      disablePointer: window.isIPad ? false : !isMobile,
      interactiveScrollbars: true,
      probeType: 2,
    });

    this.scroll = scroll;
    if (!isGunterExport) {
      scrollController.chartScrollLocked = true;
      scroll.on('scroll', this.handleScroll);
      scroll.on('scroll', this.linkageScroll);
      scroll.on('scrollStart', () => {
        scrollController.chartScrollLocked = true;
        scrollController.groupingScrollLocked = false;
      });
      scroll.on('scrollEnd', () => {
        scrollController.chartScrollLocked = false;
        scrollController.groupingScrollLocked = true;
      });
    }

    if (window.isWindows) {
      window.addEventListener('wheel', this.handleWheel);
    }

    this.uninstallScroll = scrollController.install('chartScroll', scroll);
    this.updateVisibleRange(scroll);
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.gunterView.grouping !== prevProps.gunterView.grouping) {
        this.debounceUpdateVisibleRange();
      }

      if (this.props.gunterView.zoom !== prevProps.gunterView.zoom) {
        this.props.scrollController.zoomReady = true;
        const { periodList } = this.props.gunterView;
        const chartScroll = this.scroll;
        if (!chartScroll) return;
        const newWidth = periodList.reduce((count, item) => count + item.width, 0);
        const oldWidth = prevProps.gunterView.periodList.reduce((count, item) => count + item.width, 0);
        const diff = oldWidth - newWidth;
        chartScroll.refresh();
        chartScroll.scrollTo(chartScroll.x + diff / 2, chartScroll.y);

        chartScroll._execEvent('scroll');

        this.afterRender(() => chartScroll._execEvent('scroll'));
        return;
      }

      if (
        this.props.gunterView.periodType !== prevProps.gunterView.periodType ||
        this.props.gunterView.loading !== prevProps.gunterView.loading ||
        this.props.gunterView.isRefresh !== prevProps.gunterView.isRefresh
      ) {
        this.afterRender(() => {
          this.props.scrollController.zoomReady = true;
          const chartScroll = this.scroll;
          if (!chartScroll) return;
          chartScroll.refresh();
          chartScroll.scrollTo(isGunterExport ? 0 : chartScroll.maxScrollX / 2, chartScroll.y);

          chartScroll._execEvent('scroll');
        });
        this.headerEl = null;
        this.timeDotWrapperEl = null;
      }

      if (this.props.gunterView.groupingVisible !== prevProps.gunterView.groupingVisible) {
        this.scroll?.refresh();
        this.scroll?._execEvent('scroll');

        if (this.props.gunterView.groupingVisible) {
          this.afterRender(() => {
            const { scrollController } = this.props;
            const { groupingScroll } = scrollController.getSnapshot();
            if (!groupingScroll) return;
            const controlHeader = scrollController.root?.querySelector('.groupingControlHeader');
            groupingScroll.refresh();
            groupingScroll._execEvent('scroll');
            if (controlHeader) {
              controlHeader.style.width = `${groupingScroll.scrollerWidth}px`;
              controlHeader.classList.remove('hide');
            }
          });
        }
      }
    }
  }
  override componentWillUnmount() {
    const chartScroll = this.scroll;
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();
    this.uninstallScroll?.();
    this.scroll = undefined;

    if (chartScroll) {
      chartScroll.off('scroll', this.handleScroll);
      chartScroll.off('scroll', this.linkageScroll);
      chartScroll.destroy && chartScroll.destroy();
    }

    if (window.isWindows) {
      window.removeEventListener('wheel', this.handleWheel);
    }
    this.debounceUpdateVisibleRange.cancel && this.debounceUpdateVisibleRange.cancel();
  }
  updateVisibleRange = (scroll?: any) => {
    if (isGunterExport) return;
    const { gunterView } = this.props;
    const visibleRange = getGunterVisibleRange(scroll || this.scroll, gunterView.grouping);
    if (!isSameGunterVisibleRange(this.state.visibleRange, visibleRange)) {
      this.setState({
        visibleRange,
      });
    }
  };
  setScrollValue = value => {
    const chartScroll = this.scroll;
    if (!chartScroll) return;
    chartScroll.scrollTo(chartScroll.x + value, chartScroll.y);
    chartScroll._execEvent('scroll');
  };
  handleScroll = () => {
    const { viewConfig, periodList } = this.props.gunterView;
    const chartScroll = this.scroll;
    if (!chartScroll) return;
    const { loading } = this.state;
    const { periodCount } = viewConfig;
    const movePeriodCount = periodCount / 2;
    const scrollLeft = Math.abs(chartScroll.x);
    const boundary = (10 / 100) * screen.width;

    if (!chartScroll.enabled || !periodList.length) {
      return;
    }

    this.updateVisibleRange(chartScroll);

    if (boundary >= scrollLeft && loading) {
      this.props.loadLeftPeriodList();
      this.setState(
        {
          loading: false,
        },
        () => {
          const { periodList } = this.props.gunterView;
          const value = periodList
            .slice(0, movePeriodCount)
            .map(item => item.width)
            .reduce((a, b) => a + b, 0);
          this.setScrollValue(-value);
        },
      );
      return;
    }

    if (scrollLeft >= chartScroll.scrollerWidth - chartScroll.wrapperWidth - boundary && loading) {
      this.props.loadRightPeriodList();
      this.setState(
        {
          loading: false,
        },
        () => {
          const { periodList } = this.props.gunterView;
          const value = periodList
            .slice(periodList.length - movePeriodCount)
            .map(item => item.width)
            .reduce((a, b) => a + b, 0);
          this.setScrollValue(value);
        },
      );
      return;
    }

    if (!loading) {
      this.setState({
        loading: true,
      });
    }

    if (!this.headerEl) {
      this.headerEl = this.props.scrollController.root?.querySelector('.gunterChartHeader .headerScroll');
    }

    if (!this.timeDotWrapperEl) {
      this.timeDotWrapperEl = this.props.scrollController.root?.querySelector('.gunterChart .timeDotWrapper');
    }

    this.headerEl && (this.headerEl.style.transform = `translateX(${chartScroll.x}px)`);
    this.timeDotWrapperEl && (this.timeDotWrapperEl.style.transform = `translateY(${chartScroll.y}px)`);
  };
  linkageScroll = () => this.props.scrollController.syncVertical('chartScroll');
  handleUpdateGroupingVisible = () => {
    this.props.updateGroupingVisible();
  };
  handleWheel = (e: WheelEvent) => {
    const chartScroll = this.scroll;
    if (chartScroll && e.shiftKey && this.props.scrollController.root?.contains(e.target)) {
      if (e.deltaY >= 0) {
        chartScroll.scrollTo(chartScroll.x - 30, chartScroll.y);
      } else {
        chartScroll.scrollTo(chartScroll.x + 30, chartScroll.y);
      }
    }
  };
  renderContent() {
    const { gunterView, buttonsCheckStatus } = this.props;
    const { withoutArrangementVisible } = gunterView;
    const { visibleRange } = this.state;
    return (
      <div className="Relative">
        <TimeCanvas />
        <TimeBlock buttonsCheckStatus={buttonsCheckStatus} visibleRange={isGunterExport ? undefined : visibleRange} />
        {withoutArrangementVisible && <SpeedCreateTime />}
      </div>
    );
  }
  renderLoading() {
    return (
      <div className="Relative w100">
        <Skeleton
          style={{ flex: 1 }}
          direction="column"
          widths={['30%', '40%', '90%', '60%']}
          active
          itemStyle={{ marginBottom: '10px' }}
        />
        <Skeleton
          style={{ flex: 1 }}
          direction="column"
          widths={['40%', '55%', '100%', '80%']}
          active
          itemStyle={{ marginBottom: '10px' }}
        />
        <Skeleton
          style={{ flex: 2 }}
          direction="column"
          widths={['45%', '100%', '100%', '100%']}
          active
          itemStyle={{ marginBottom: '10px' }}
        />
      </div>
    );
  }
  override render() {
    const { gunterView, isMobile } = this.props;
    const { loading, groupingVisible, chartScroll } = gunterView;
    return (
      <div className="gunterChart flexColumn flex">
        <Header />
        <div className="flex Relative overflowHidden">
          <div className="gunterChartWrapper" ref={this.$ref}>
            <div className={cx('gunterChartScroller', { w100: loading })}>
              {!loading && chartScroll && this.renderContent()}
            </div>
          </div>
          {loading && this.renderLoading()}
          {!loading && chartScroll && (
            <Fragment>
              <TimeDot />
              <ToolBar isMobile={isMobile} />
            </Fragment>
          )}
          {!isMobile && (
            <div
              className={cx('gunterDivider valignWrapper pointer', { hideGrouping: !groupingVisible })}
              onClick={this.handleUpdateGroupingVisible}
              onMouseOver={() => {
                if (!groupingVisible) return;
                const el = this.props.scrollController.root?.querySelector('.gunterDirectory');
                if (el) el.style.borderColor = 'var(--color-primary)';
              }}
              onMouseOut={() => {
                if (!groupingVisible) return;
                const el = this.props.scrollController.root?.querySelector('.gunterDirectory');
                if (el) el.style.borderColor = null;
              }}
            >
              <Icon className="textDisabled" icon="a-arrowback" />
            </div>
          )}
        </div>
      </div>
    );
  }
}

function GunterChartContainer(props) {
  const { gunterView, base, worksheetInfo, views, sheetButtons, printList, sheetSwitchPermit, ...rest } = props;
  const { viewId } = base;
  const { worksheetId } = worksheetInfo;
  const currentView = views.find(o => o.viewId === viewId) || {};
  const grouping = gunterView.grouping || [];

  const allRecordIds = useMemo(() => {
    const ids = [];
    grouping.forEach(group => {
      (group.rows || []).forEach(row => {
        if (row && row.rowid) {
          ids.push(row.rowid);
        }
      });
    });
    return _.uniq(ids);
  }, [grouping]);

  const operateButtons = useMemo(() => {
    let buttons = getSheetOperatesButtons(currentView, { buttons: sheetButtons, printList });
    buttons = filterButtonBySheetSwitchPermit(buttons, sheetSwitchPermit, viewId);
    return buttons;
  }, [currentView, sheetButtons, printList, sheetSwitchPermit, viewId]);

  const btnIds = useMemo(() => getSheetOperateButtonIds(operateButtons), [operateButtons]);

  const { buttonsCheckStatus } = useButtonStatusOfRows(worksheetId, allRecordIds, btnIds);

  return <GunterChart {...rest} gunterView={gunterView} base={base} buttonsCheckStatus={buttonsCheckStatus} />;
}

export default connect(
  (state: RootState) => ({
    gunterView: state.sheet.gunterView,
    base: state.sheet.base,
    worksheetInfo: state.sheet.worksheetInfo,
    views: state.sheet.views,
    sheetButtons: state.sheet.sheetButtons,
    printList: state.sheet.printList,
    sheetSwitchPermit: state.sheet.sheetSwitchPermit || [],
  }),
  dispatch => bindActionCreators(actions, dispatch),
)(withGunterScroll(GunterChartContainer, { nested: true }));
