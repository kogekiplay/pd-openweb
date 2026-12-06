import { Component } from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { UserHead } from 'ming-ui';
import { isSameType } from 'worksheet/common/ViewConfig/util';
import type { RootState } from 'src/redux/types';

type GroupContentProps = {
  base: { appId?: string | undefined };
  group: { name?: string | undefined };
  viewConfig: { viewControl?: string | undefined };
  controls: readonly import('src/utils/controlTypes').FormControl[];
  worksheetInfo: { projectId?: string | undefined };
};

let GroupContent = class GroupContent extends Component<GroupContentProps> {
  constructor(props: GroupContentProps) {
    super(props);
  }

  override render() {
    const { base, group, viewConfig, controls, worksheetInfo } = this.props;
    const { viewControl } = viewConfig;
    const groupControl =
      _.find(controls, {
        controlId: viewControl,
      }) || {};

    if (group.name && isSameType([26], groupControl)) {
      const data = safeParse(group.name);
      return (
        <div className="flexRow alignItemsCenter userHeadWrap">
          <UserHead
            key={data.accountId}
            projectId={worksheetInfo.projectId}
            size={24}
            user={{ ...data, accountId: data.accountId, userHead: data.avatar }}
            className={'roleAvatar flexShrink0'}
            appId={base.appId}
          />
          <span
            className={cx('mLeft6 flexShrink0', {
              'flex WordBreak overflow_ellipsis': true,
            })}
          >
            {data.fullname}
          </span>
        </div>
      );
    }

    if (group.name && isSameType([27, 48], groupControl)) {
      const row = safeParse(group.name || '{}');
      return row[isSameType([27], groupControl) ? 'departmentName' : 'organizeName'];
    }

    return group.name || _l('为空');
  }
};
GroupContent = connect((state: RootState) => ({
  ..._.pick(state.sheet.gunterView, ['viewConfig']),
  ..._.pick(state.sheet, ['isCharge', 'base', 'worksheetInfo', 'controls']),
}))(GroupContent) as unknown as typeof GroupContent;
export default GroupContent as unknown as React.ComponentType<Pick<GroupContentProps, 'group'>>;
