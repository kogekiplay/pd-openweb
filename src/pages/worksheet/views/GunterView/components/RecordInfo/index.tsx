import { Component } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import { RecordInfoModal } from 'mobile/Record';
import RecordInfoWrapper from 'worksheet/common/recordInfo/RecordInfoWrapper';
import * as actions from 'worksheet/redux/actions/gunterview';
import type { RootState } from 'src/redux/types';
import { browserIsMobile } from 'src/utils/common';
import type { RecordRow } from 'src/utils/controlTypes';

const isMobile = browserIsMobile();
let RecordInfo = class RecordInfo extends Component<any, any> {
  constructor(props: Record<string, unknown>) {
    super(props);
  }

  override componentDidMount() {
    const { row } = this.props;
    (this.props as { updateEditIndex: typeof actions.updateEditIndex }).updateEditIndex(row.rowid);
  }

  getCurrentSheetRows() {
    const { row, grouping } = this.props;
    const { groupId } = row;
    const { rows }: { rows?: RecordRow[] } =
      _.find(grouping, {
        key: groupId,
      }) || {};
    return rows;
  }

  override render() {
    const { row, isCharge, base, worksheetInfo, sheetSwitchPermit, hideRecord, onClose, view } = this.props;

    if (isMobile) {
      return (
        <RecordInfoModal
          className="full"
          visible
          appId={worksheetInfo.appId}
          worksheetId={worksheetInfo.worksheetId}
          enablePayment={worksheetInfo.enablePayment}
          worksheetInfo={worksheetInfo}
          viewId={base.viewId}
          rowId={row.rowid}
          onClose={onClose}
        />
      );
    } else {
      return (
        <RecordInfoWrapper
          enablePayment={worksheetInfo.enablePayment}
          showPrevNext
          sheetSwitchPermit={sheetSwitchPermit}
          from={1}
          visible
          recordId={row.rowid}
          projectId={worksheetInfo.projectId}
          worksheetId={worksheetInfo.worksheetId}
          rules={worksheetInfo.rules}
          currentSheetRows={this.getCurrentSheetRows()}
          hideRecordInfo={onClose}
          hideRows={(rowIds: string[]) => hideRecord(rowIds[0])}
          updateRows={(_ids: string[], newItem: RecordRow, updateControls: Parameters<typeof actions.updateRecord>[1]) => {
            (this.props as { updateRecord: typeof actions.updateRecord }).updateRecord(row, updateControls, newItem);
          }}
          isCharge={isCharge}
          appId={worksheetInfo.appId}
          viewId={base.viewId}
          // 详情按钮区需要 view.advancedSetting.detailgroup 才能渲染自定义动作分组，补传当前视图
          view={view}
        />
      );
    }
  }
};
RecordInfo = connect(
  (state: RootState) => ({
    ..._.pick(state.sheet.gunterView, ['viewConfig', 'grouping']),
    ..._.pick(state.sheet, ['isCharge', 'base', 'worksheetInfo', 'controls', 'sheetSwitchPermit']),
    view: (state.sheet.views || []).find(v => v.viewId === _.get(state.sheet, 'base.viewId')) || {},
  }),
  dispatch => bindActionCreators(actions, dispatch),
)(RecordInfo) as unknown as typeof RecordInfo;
export default RecordInfo;
