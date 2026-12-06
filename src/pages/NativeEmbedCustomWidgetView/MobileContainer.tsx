import { Component } from 'react';
import { connect } from 'react-redux';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import { arrayOf, bool, func, shape } from 'prop-types';
import { initMobileGunter } from 'src/pages/worksheet/redux/actions/viewRequests';
import CustomWidgetView from 'src/pages/worksheet/views/CustomWidgetView';
import type { RootState } from 'src/redux/types';
import { getRequest } from 'src/utils/common';

const data = getRequest();
type Props = Partial<Pick<RootState['sheet'], 'loading' | 'base' | 'views'>> & { initMobileGunter?: (params: Parameters<typeof initMobileGunter>[0]) => void };

let MobileContainer = class MobileContainer extends Component<Props, object> {
  constructor(props: Props) {
    super(props);
  }

  override componentDidMount() {
    this.props.initMobileGunter!(data);
  }

  override render() {
    const { loading, base = {}, views } = this.props;
    const { appId, worksheetId, viewId } = base as Partial<RootState['sheet']['base']>;

    if (loading) {
      return (
        <div className="flexRow justifyContentCenter alignItemsCenter h100">
          <SpinLoading color="primary" />
        </div>
      );
    }

    const view = _.find(views, {
      viewId: (data as { viewId?: string }).viewId,
    });

    return <CustomWidgetView appId={appId} worksheetId={worksheetId} viewId={viewId} view={view} />;
  }
};
MobileContainer = connect(
  (state: RootState) => ({ ...state.sheet }),
  { initMobileGunter },
)(MobileContainer) as unknown as typeof MobileContainer;
export default MobileContainer;
MobileContainer.propTypes = {
  loading: bool,
  base: shape({}),
  views: arrayOf(shape({})),
  initMobileGunter: func,
};
