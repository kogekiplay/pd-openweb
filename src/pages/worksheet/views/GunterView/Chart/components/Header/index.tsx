import { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import _ from 'lodash';
import { Skeleton } from 'ming-ui';
import { withGunterScroll } from 'worksheet/views/GunterView/scrollContext';
import type { RootState } from 'src/redux/types';
import MajorAxisLabel from '../MajorAxisLabel';
import MinorAxisLabel from '../MinorAxisLabel';
import Today from '../Today';

type Period = { width: number; time: string; left?: number; isToday?: boolean };

class GunterChartHeader extends Component<any, any> {
  constructor(props: object) {
    super(props);
  }

  renderContent() {
    const { periodType, periodList, periodParentList }: { periodType: number; periodList: Period[]; periodParentList: Period[] } = this.props['gunterView'];
    return (
      <Fragment>
        <div className="majorTimeAxis flexRow">
          {periodParentList.map((item, index: number) => (
            <MajorAxisLabel key={index} item={item} periodType={periodType} />
          ))}
        </div>
        <div className="minorTimeAxis flexRow">
          {periodList.map((item, index: number) => (
            <MinorAxisLabel key={index} item={item} periodType={periodType} />
          ))}
        </div>
      </Fragment>
    );
  }

  renderLoading() {
    return (
      <Skeleton
        style={{
          flex: 1,
        }}
        direction="column"
        widths={['100%', '100%']}
        active
        itemStyle={{
          marginBottom: '5px',
        }}
      />
    );
  }

  override render() {
    const { gunterView } = this.props;
    const { loading, periodList, chartScroll }: { loading: boolean; periodList: Period[]; chartScroll?: object } = gunterView;
    const wrapperWidth = periodList.length ? periodList.map(item => item.width).reduce((a, b) => a + b) : 0;
    return (
      <div className="gunterChartHeader">
        <div className="headerWrapper">
          <div
            className="headerScroll"
            style={{
              width: loading ? '100%' : wrapperWidth,
            }}
          >
            {loading || !chartScroll ? this.renderLoading() : this.renderContent()}
          </div>
        </div>
        {!loading && chartScroll && <Today />}
      </div>
    );
  }
}
export default connect((state: RootState) => ({ ..._.pick(state.sheet, ['gunterView', 'base']) }))(
  withGunterScroll(GunterChartHeader, { nested: true }),
);
