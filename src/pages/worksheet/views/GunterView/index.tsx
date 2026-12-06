import { Component, Fragment, lazy, Suspense } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import DragMask from 'worksheet/common/DragMask';
import * as actions from 'worksheet/redux/actions/gunterview';
import { PERIOD_TYPE } from 'src/pages/worksheet/views/GunterView/config';
import type { RootState } from 'src/redux/types';
import { browserIsMobile } from 'src/utils/common';
import GunterChart from './Chart';
import { GunterScrollContext } from './scrollContext';
import { createGunterScrollController } from './scrollState';
import { getMaxTime } from './util';
import './index.less';

const SelectionIndicator = lazy(() => import('./components/SelectionIndicator'));
const GunterDirectory = lazy(() => import('./Directory'));

const Drag = styled.div(
  ({ left }) => `
  position: absolute;
  z-index: 2;
  left: ${left}px;
  width: 2px;
  height: 100%;
  cursor: ew-resize;
  &:hover {
    border-left: 1px solid var(--color-border-primary);
  }
`,
);
const isGunterExport = location.href.includes('gunterExport');
let Gunter = class Gunter extends Component<any, any> {
  readonly scrollController = createGunterScrollController();
  unbindScroll?: () => void;
  refreshTimer?: ReturnType<typeof setTimeout>;
  setRoot = (node: HTMLDivElement | null) => {
    this.scrollController.root = node;
  };

  constructor(props) {
    super(props);
    const { view } = props;
    this.state = {
      directoryWidth: this.getDirectoryWidth(view.viewId),
      dragMaskVisible: false,
      maxWidth: 0,
    };
  }

  override componentDidMount() {
    const { view, updateViewConfig, noLoadAtDidMount } = this.props;
    this.unbindScroll = this.props.bindGunterScroll(this.scrollController);
    const binding = this.unbindScroll;
    const { calendartype } = view.advancedSetting;
    updateViewConfig();
    this.handleInitGroupingVisible(view.viewId);

    if (isGunterExport) {
      this.props.fetchRows();
    } else {
      const gunterViewType = localStorage.getItem(`gunterViewType-${view.viewId}`);
      const periodType = gunterViewType
        ? Number(gunterViewType)
        : calendartype
          ? Number(calendartype)
          : PERIOD_TYPE.day;

      if (!noLoadAtDidMount) {
        this.props.fetchRows(grouping => {
          if (this.unbindScroll === binding) this.props.updataPeriodType(periodType, getMaxTime(grouping));
        });
      } else {
        this.props.updataPeriodType(periodType);
      }
    }

    const viewEl = this.scrollController.root;
    this.setState({
      maxWidth: viewEl ? (60 / 100) * viewEl.offsetWidth : 0,
    });
  }

  override componentWillUnmount() {
    clearTimeout(this.refreshTimer);
    this.unbindScroll?.();
    this.unbindScroll = undefined;
    this.props.destroyGunterView();
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      const { view } = this.props;

      if (
        view.viewId !== prevProps.view.viewId ||
        view.worksheetId !== prevProps.view.worksheetId ||
        this.props.base.chartId !== prevProps.base.chartId
      ) {
        clearTimeout(this.refreshTimer);
        this.unbindScroll?.();
        this.unbindScroll = this.props.bindGunterScroll(this.scrollController);
        this.handleInitGroupingVisible(view.viewId);
        this.props.updateViewConfig();
        this.props.resetLoadGunterView();
        this.setState({
          directoryWidth: this.getDirectoryWidth(view.viewId),
        });
        return;
      }

      if (
        view.advancedSetting.navshow !== prevProps.view.advancedSetting.navshow ||
        view.advancedSetting.navfilters !== prevProps.view.advancedSetting.navfilters ||
        !_.isEqual(view.moreSort, prevProps.view.moreSort)
      ) {
        this.props.resetLoadGunterView();
        this.setState({
          directoryWidth: this.getDirectoryWidth(view.viewId),
        });
      }

      if (view.advancedSetting.calendartype !== prevProps.view.advancedSetting.calendartype) {
        const type = view.advancedSetting.calendartype ? Number(view.advancedSetting.calendartype) : PERIOD_TYPE.day;
        this.props.changeViewType(type, this.scrollController);
      }

      if (view.advancedSetting.unweekday !== prevProps.view.advancedSetting.unweekday) {
        this.props.updateViewConfig();
        this.props.refreshGunterView();
      }

      if (view.advancedSetting.colorid !== prevProps.view.advancedSetting.colorid) {
        this.props.updateViewConfig();
        this.props.updateRecordTimeBlockColor();
      }

      if (view.advancedSetting.clicktype !== prevProps.view.advancedSetting.clicktype) {
        this.props.updateViewConfig();
      }

      if (
        view.viewControl !== prevProps.view.viewControl ||
        view.advancedSetting.viewtitle !== prevProps.view.advancedSetting.viewtitle ||
        view.advancedSetting.milepost !== prevProps.view.advancedSetting.milepost ||
        view.advancedSetting.begindate !== prevProps.view.advancedSetting.begindate ||
        view.advancedSetting.enddate !== prevProps.view.advancedSetting.enddate ||
        view.advancedSetting.showgroupcolor !== prevProps.view.advancedSetting.showgroupcolor ||
        view.advancedSetting.navtitle !== prevProps.view.advancedSetting.navtitle ||
        view.advancedSetting.customitems !== prevProps.view.advancedSetting.customitems
      ) {
        this.props.updateViewConfig();
        this.props.fetchRows();
      }

      if (
        !_.isEqual(view.displayControls, prevProps.view.displayControls) ||
        !_.isEqual(view.showControls, prevProps.view.showControls) ||
        view.advancedSetting.abstract !== prevProps.view.advancedSetting.abstract ||
        view.coverCid !== prevProps.view.coverCid
      ) {
        // 等待 Worksheet/SaveWorksheetView 接口更新 displayControls 后再重新请求
        clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(() => {
          this.props.updateViewConfig();
          this.props.fetchRows();
        }, 200);
      }
    }
  }

  handleInitGroupingVisible = (viewId: string) => {
    const gunterGroupingVisible = localStorage.getItem(`gunterGroupingVisible-${viewId}`) === 'false' ? false : true;
    this.props.updateGroupingVisible(isGunterExport ? true : gunterGroupingVisible);
  };

  getDirectoryWidth(viewId: string) {
    const gunterDirectoryWidth = localStorage.getItem(`gunterDirectoryWidth-${viewId}`);
    const worksheetContentBoxEl = document.querySelector('.worksheetSheet');
    const contentBoxWidth = worksheetContentBoxEl ? worksheetContentBoxEl.clientWidth / 3 : 210;
    return isGunterExport ? 570 : gunterDirectoryWidth ? Number(gunterDirectoryWidth) : contentBoxWidth;
  }

  override render() {
    const { view, loading, groupingVisible, layoutType } = this.props;
    const { directoryWidth, dragMaskVisible, maxWidth } = this.state;
    const isMobile = browserIsMobile() || layoutType === 'mobile';
    return (
      <GunterScrollContext.Provider value={this.scrollController}>
        <div
          ref={this.setRoot}
          className={cx('gunterView flexRow', `gunterView-${view.viewId}`, {
            gunterViewLoading: loading,
          })}
        >
          {groupingVisible && !isMobile && (
            <Fragment>
              {dragMaskVisible && (
                <DragMask
                  value={directoryWidth}
                  min={210}
                  max={maxWidth}
                  onChange={value => {
                    const { chartScroll, groupingScroll } = this.scrollController.getSnapshot();
                    this.setState({
                      dragMaskVisible: false,
                      directoryWidth: value,
                    });
                    safeLocalStorageSetItem(`gunterDirectoryWidth-${view.viewId}`, value);
                    chartScroll?.refresh();
                    chartScroll?._execEvent('scroll');
                    groupingScroll?.refresh();
                    groupingScroll?._execEvent('scroll');
                  }}
                />
              )}
              <Suspense fallback={null}>
                <GunterDirectory width={directoryWidth} />
              </Suspense>
              <Drag
                left={directoryWidth}
                onMouseDown={() =>
                  this.setState({
                    dragMaskVisible: true,
                  })
                }
              />
            </Fragment>
          )}
          <GunterChart isMobile={isMobile} />
          {!loading && !isMobile && (
            <Suspense fallback={null}>
              <SelectionIndicator />
            </Suspense>
          )}
        </div>
      </GunterScrollContext.Provider>
    );
  }
};
Gunter = connect(
  (state: RootState) => ({
    ..._.pick(state.sheet.gunterView, ['loading', 'groupingVisible']),
    base: state.sheet.base,
  }),
  dispatch => bindActionCreators(actions, dispatch),
)(Gunter);
export default Gunter;
