import { Component } from 'react';
import { connect } from 'react-redux';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import ViewErrorPage from 'mobile/RecordList/View/components/ViewErrorPage';
import { SYS } from 'src/pages/widgetConfig/config/widget';
import { initMobileGunter } from 'src/pages/worksheet/redux/actions/viewRequests';
import type { RootState } from 'src/redux/types';
import { getRequest } from 'src/utils/common';
import { getAdvanceSetting } from 'src/utils/control';
import Gunter from './index.jsx';
import { isGunterGroupMultiSelectControl } from './util';
import type { FormControl } from 'src/utils/controlTypes';

const data = getRequest() as ReturnType<typeof getRequest> & { viewId?: string };
let MobileGunter = class MobileGunter extends Component<any, any> {
  constructor(props: any) {
    super(props);
  }

  override componentDidMount() {
    (this.props as { initMobileGunter: typeof initMobileGunter }).initMobileGunter(data);
  }

  override render() {
    const { loading, views, controls } = this.props;

    if (loading) {
      return (
        <div className="flexRow justifyContentCenter alignItemsCenter h100">
          <SpinLoading color="primary" />
        </div>
      );
    }

    const view = _.find(views, {
      viewId: data.viewId,
    });

    const { begindate = '', enddate = '' } = getAdvanceSetting(view);
    const groupControl = controls.find((item: FormControl) => item.controlId === view.viewControl);
    const timeControls = controls.filter(
      (item: FormControl) =>
        !SYS.includes(item.controlId!) &&
        (_.includes([15, 16], item.type) || (item.type === 38 && item.enumDefault === 2)),
    );
    const timeControlsIds = timeControls.map((o: FormControl) => o.controlId);
    const isDelete = begindate && !timeControlsIds.includes(begindate);
    const isDeleteEnd = enddate && !timeControlsIds.includes(enddate);

    if (view.viewControl && isGunterGroupMultiSelectControl(groupControl)) {
      return (
        <ViewErrorPage
          icon="gantt"
          viewName={_l('甘特图')}
          color="var(--color-cyan)"
          errorInfo={_l('该字段不支持作为分组')}
        />
      );
    }

    if (isDelete || !begindate || !enddate || isDeleteEnd) {
      return <ViewErrorPage icon="gantt" viewName={_l('甘特图')} color="var(--color-cyan)" />;
    }

    return <Gunter view={view} />;
  }
};
MobileGunter = connect(
  (state: RootState) => ({ ...state.sheet }),
  { initMobileGunter },
)(MobileGunter) as unknown as typeof MobileGunter;
export default MobileGunter;
