import type { CustomPageConfig } from 'src/pages/customPage/configTypes';
import type { AppWidget } from 'src/pages/customPage/redux/types';
import type { AppDetail } from 'src/pages/PageHeader/redux/types';
import { lazy, Suspense } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import type { RootState } from 'src/redux/types';
import * as actions from './redux/actions';

const LoadableTabs = lazy(() =>
  import('src/pages/customPage/components/editWidget/tabs').then(component => ({
    default: component.Tabs,
  })),
);

interface TabsContentProps {
  widget: AppWidget;
  layoutType: 'mobile';
  isMobile: boolean;
  ids: { appId?: string | undefined; worksheetId?: string | undefined };
  apk: AppDetail;
  themeColor?: string | undefined;
  editable: boolean;
  components: AppWidget[];
  customPageConfig?: CustomPageConfig | undefined;
  updateComponents?: ((components: AppWidget[]) => void) | undefined;
  loadFilterComponentCount?: number | undefined;
  updateLoadFilterComponentCount?: ((count: number) => void) | undefined;
}

const TabsContent = (props: TabsContentProps) => {
  return (
    <Suspense fallback={null}>
      <LoadableTabs {...props} />
    </Suspense>
  );
};

export default connect(
  (state: RootState) => ({
    loadFilterComponentCount: state.mobile.loadFilterComponentCount,
  }),
  dispatch => bindActionCreators(_.pick(actions, ['updateLoadFilterComponentCount']), dispatch),
)(TabsContent);
