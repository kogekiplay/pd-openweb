import { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import * as actions from 'worksheet/redux/actions/gunterview';
import { PERIOD_TYPE, PERIODS } from 'worksheet/views/GunterView/config';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';
import type { RootState } from 'src/redux/types';
import { browserIsMobile } from 'src/utils/common';

const IconWrap = styled(Icon)`
  &.disable {
    opacity: 0.5;
    cursor: inherit;
  }
  &.hoverColor:hover:not(.disable) {
    color: var(--color-primary-text) !important;
  }
`;
let Zoom = class Zoom extends Component<any, any> {
  declare props: Readonly<{ scrollController?: any; updataPeriodType?: any; zoomGunterView?: any; [key: string]: any }>;

  declare isMobile: boolean;

  constructor(props: any) {
    super(props);
    this.isMobile = browserIsMobile();
  }

  handleReduce = () => {
    if (!this.props.scrollController.zoomReady) {
      return;
    }

    this.props.scrollController.zoomReady = false;
    const { periodType } = this.props;
    PERIODS.forEach((item, index) => {
      if (item.value === periodType) {
        const next = PERIODS[index + 1];

        if (next || item.minDayWidth > item.defaultMinDayWidth) {
          const value = item.minDayWidth - 4;

          if (next && value <= next.minDayWidth) {
            this.props.updataPeriodType(next.value);
            item.minDayWidth = item.defaultMinDayWidth;
          } else {
            item.minDayWidth = value;
            this.props.zoomGunterView();
          }
        }
      }
    });
  };
  handleAdd = () => {
    if (!this.props.scrollController.zoomReady) {
      return;
    }

    this.props.scrollController.zoomReady = false;
    const { periodType } = this.props;
    PERIODS.forEach((item, index) => {
      if (item.value === periodType) {
        const next = PERIODS[index - 1];

        if (next || item.minDayWidth < item.defaultMinDayWidth) {
          const value = item.minDayWidth + 4;

          if (next && value >= next.minDayWidth) {
            this.props.updataPeriodType(next.value);
            item.minDayWidth = item.defaultMinDayWidth;
          } else {
            item.minDayWidth = value;
            this.props.zoomGunterView();
          }
        }
      }
    });
  };

  override render() {
    const { periodType } = this.props;
    const { minDayWidth, defaultMinDayWidth } =
      _.find(PERIODS, {
        value: periodType,
      }) || {};
    const reduceDisable = periodType === PERIOD_TYPE.year && minDayWidth! <= defaultMinDayWidth!;
    const addDisable = periodType === PERIOD_TYPE.day && minDayWidth! >= defaultMinDayWidth!;
    return (
      <Fragment>
        <Tooltip title={this.isMobile ? '' : <span>{_l('缩小')}</span>}>
          <IconWrap
            className={cx('Font18 textSecondary pointer mRight12 mLeft12', {
              disable: reduceDisable,
              hoverColor: !this.isMobile,
            })}
            icon="minus"
            onClick={reduceDisable ? _.noop : this.handleReduce}
          />
        </Tooltip>
        <Tooltip title={this.isMobile ? '' : <span>{_l('放大')}</span>}>
          <IconWrap
            className={cx('Font18 textSecondary pointer mLeft6', {
              disable: addDisable,
              hoverColor: !this.isMobile,
            })}
            icon="add1"
            onClick={addDisable ? _.noop : this.handleAdd}
          />
        </Tooltip>
      </Fragment>
    );
  }
};
Zoom = connect(
  (state: RootState) => ({ ..._.pick(state.sheet.gunterView, ['periodType', 'zoom']) }),
  dispatch => bindActionCreators(actions, dispatch),
)(withGunterScroll(Zoom)) as unknown as typeof Zoom;
export default Zoom;
