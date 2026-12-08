import { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import * as actions from 'worksheet/redux/actions/gunterview';
import GroupContent from 'worksheet/views/GunterView/components/GroupContent';
import { getVisibleGunterGroups } from 'worksheet/views/GunterView/virtual';
import type { RootState } from 'src/redux/types';
import type { RecordRow } from 'src/utils/controlTypes';
import RecordWrapper from './RecordWrapper';
import './index.less';

const lineHeight = 32;
const groupingBlockHeight = 7;
const rowBlockHeight = 14;
let TimeBlock = class TimeBlock extends Component<any, any> {
  declare props: { gunterView?: any; [key: string]: any };

  constructor(props: any) {
    super(props);
  }

  renderRow(row: RecordRow & { left?: number; width?: number }, groupKey: string, index: number) {
    const { buttonsCheckStatus } = this.props;
    const style = {
      top: index * lineHeight + (lineHeight / 2 - rowBlockHeight / 2),
      left: row.left,
      width: row.width,
    };
    return (
      <RecordWrapper
        key={row.rowid}
        groupKey={groupKey}
        row={row}
        style={style}
        buttonsCheckStatus={buttonsCheckStatus}
      />
    );
  }

  renderGroupingItem({ group: item, groupVisible, rows }: { group: any; groupVisible: boolean; rows: Array<{ row: RecordRow; rowIndex: number }> }) {
    const { updateGroupSubVisible } = this.props;
    const { groupingIndex } = item;
    return (
      <Fragment key={item.key}>
        {groupVisible && (
          <div
            className="groupingBlock"
            style={{
              top: groupingIndex * lineHeight + (lineHeight / 2 - groupingBlockHeight / 2),
              left: item.left,
              width: item.width,
              color: item.color,
            }}
            onClick={() => {
              updateGroupSubVisible(item.key);
            }}
          >
            <span className="recordTitle textPrimary">{<GroupContent group={item} />}</span>
          </div>
        )}
        {item.subVisible &&
          rows.map(({ row, rowIndex }) => Number((row as RecordRow & { width?: number }).width) > 0 && this.renderRow(row, item.key, rowIndex))}
      </Fragment>
    );
  }

  override render() {
    const { visibleRange } = this.props;
    const { grouping, withoutArrangementVisible } = this.props.gunterView;
    const visibleGroups = getVisibleGunterGroups(grouping, visibleRange, withoutArrangementVisible);
    return (
      <div className="timeBlockWrapper">
        {visibleGroups.map(item => Number((item.group as typeof item.group & { width?: number }).width) > 0 && this.renderGroupingItem(item))}
      </div>
    );
  }
};
TimeBlock = connect(
  (state: RootState) => ({ ..._.pick(state.sheet, ['gunterView']) }),
  dispatch => bindActionCreators(actions, dispatch),
)(TimeBlock) as unknown as typeof TimeBlock;
export default TimeBlock;
