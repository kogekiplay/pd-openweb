import React, { Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import styled from 'styled-components';
import * as actions from 'worksheet/redux/actions/gunterview';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';
import type { RootState } from 'src/redux/types';

const SelectionIndicatorWrapper = styled.div(
  ({ color }) => `
  width: 100%;
  height: 32px;
  position: absolute;
  top: 0;
  left: 0;
  background: ${color};
  pointer-events: none;
`,
);
const headerHeight = 60;
const rowHeight = 32;
let SelectionIndicator = class SelectionIndicator extends React.Component<any, any> {
  declare props: { editIndex?: number; updateEditIndex?: any; [key: string]: any };
  declare gunterViewEl: HTMLElement | null;
  declare appEl: Element | null;

  constructor(props: any) {
    super(props);
    this.state = {
      top: null,
      height: rowHeight,
    };
  }

  override componentDidUpdate(prevProps: any) {
    if (!shallowEqual(prevProps, this.props)) {
      const { groupingScroll, grouping } = this.props;

      if (groupingScroll !== prevProps.groupingScroll) {
        prevProps.groupingScroll?.off('scrollStart', this.handleMouseLeave);
        groupingScroll?.on('scrollStart', this.handleMouseLeave);
      }

      if (!_.isEqual(grouping, prevProps.grouping) && groupingScroll && groupingScroll.y) {
        this.handleMouseLeave();
      }
    }
  }

  override componentDidMount() {
    const { chartScroll, groupingScroll, scrollController } = this.props;
    this.gunterViewEl = scrollController.root;
    this.gunterViewEl && this.gunterViewEl.addEventListener('mousemove', this.handleMouseMove);
    this.gunterViewEl && this.gunterViewEl.addEventListener('mouseleave', this.handleMouseLeave);
    this.appEl = document.querySelector('#app');
    this.appEl?.addEventListener('click', this.handleClick);
    chartScroll.on('scrollStart', this.handleMouseLeave);
    groupingScroll && groupingScroll.on('scrollStart', this.handleMouseLeave);
  }

  override componentWillUnmount() {
    const { chartScroll, groupingScroll } = this.props;
    this.gunterViewEl && this.gunterViewEl.removeEventListener('mousemove', this.handleMouseMove);
    this.gunterViewEl && this.gunterViewEl.removeEventListener('mouseleave', this.handleMouseLeave);
    this.appEl?.removeEventListener('click', this.handleClick);
    chartScroll.off('scrollStart', this.handleMouseLeave);
    groupingScroll && groupingScroll.off('scrollStart', this.handleMouseLeave);
  }

  handleClick = () => {
    const { editIndex, updateEditIndex } = this.props;

    if (_.isNumber(editIndex)) {
      updateEditIndex(null);
    }
  };
  handleMouseLeave = (event?: any) => {
    this.setState({
      top: null,
    });

    if (_.isNumber(this.props.editIndex) && !event) {
      this.props.updateEditIndex(null);
    }
  };
  handleMouseMove = (event: any) => {
    const { grouping, chartScroll, editIndex } = this.props;
    const scrollY = Math.abs(chartScroll.y);
    const y = event.clientY - this.gunterViewEl!.getBoundingClientRect().top;

    if (y >= headerHeight && grouping.length) {
      const newY = y + scrollY;
      const index = Math.floor((newY - headerHeight) / rowHeight);
      const value = headerHeight - scrollY + index * rowHeight;

      if (index >= grouping[grouping.length - 1].openCount || index === editIndex) {
        this.setState({
          top: null,
        });
        return;
      }

      if (index * rowHeight <= scrollY) {
        const diff = Math.abs(index * rowHeight - scrollY);
        this.setState({
          top: value + diff,
          height: rowHeight - diff,
        });
      } else {
        this.setState({
          top: value,
          height: rowHeight,
        });
      }
    } else {
      this.setState({
        top: null,
      });
    }
  };

  override render() {
    const { editIndex, searchRecordId, chartScroll } = this.props;
    const { top, height } = this.state;
    return (
      <Fragment>
        {top !== null && (
          <SelectionIndicatorWrapper
            color="var(--color-background-hover)"
            style={{
              top,
              height,
            }}
          />
        )}
        {editIndex !== null && (
          <SelectionIndicatorWrapper
            color={searchRecordId ? 'var(--color-warning-bg)' : 'var(--color-primary-6)'}
            style={{
              top: editIndex! * rowHeight + headerHeight + chartScroll.y,
              height: rowHeight,
            }}
          />
        )}
      </Fragment>
    );
  }
};
SelectionIndicator = connect(
  (state: RootState) => ({
    ..._.pick(state.sheet.gunterView, ['editIndex', 'grouping', 'searchRecordId']),
    ..._.pick(state.sheet, ['base']),
  }),
  dispatch => bindActionCreators(actions, dispatch),
)(withGunterScroll(SelectionIndicator, { requireChart: true })) as unknown as typeof SelectionIndicator;
export default SelectionIndicator;
