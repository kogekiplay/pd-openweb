import { forwardRef, useEffect, useImperativeHandle, useMemo } from 'react';
import { Provider } from 'react-redux';
import { arrayOf, bool, element, number, shape, string } from 'prop-types';
import { updateBase } from 'worksheet/redux/actions';
import { configureStore } from 'src/redux/configureStore';
import ViewComp from './ViewComp';

interface SingleViewProps {
  allowOpenRecord?: boolean | undefined;
  config?: Record<string, unknown> | undefined;
  showPageTitle?: boolean | undefined;
  showHeader?: boolean | undefined;
  showAsSheetView?: boolean | undefined;
  singleAppId?: string | undefined;
  appId?: string | undefined;
  viewId?: string | undefined;
  worksheetId?: string | undefined;
  maxCount?: number | undefined;
  pageSize?: number | undefined;
  authRefreshTime?: number | undefined;
  chartId?: string | undefined;
  showControlIds?: string[] | undefined;
  headerLeft?: import('react').ReactNode;
  headerRight?: import('react').ReactNode;
  filtersGroup?: unknown[] | undefined;
}

type SingleViewHandle = Pick<ReturnType<typeof configureStore>, 'dispatch' | 'getState'>;

function SingleView(props: SingleViewProps, ref: import('react').ForwardedRef<SingleViewHandle>) {
  const {
    allowOpenRecord,
    config = {},
    showPageTitle,
    showHeader,
    showAsSheetView,
    singleAppId,
    appId,
    viewId,
    worksheetId,
    maxCount,
    pageSize,
    authRefreshTime,
    chartId,
    showControlIds,
    headerLeft,
    headerRight,
    filtersGroup,
  } = props;
  const store = useMemo(configureStore, []);
  useEffect(() => {
    store.dispatch(
      updateBase({
        singleAppId: singleAppId || appId,
        appId,
        viewId,
        worksheetId,
        chartId,
        maxCount,
        forcePageSize: pageSize,
        showAsSheetView,
        type: 'single',
      }),
    );
  }, []);
  useImperativeHandle(ref, () => ({
    dispatch: store.dispatch,
    getState: store.getState,
  }));
  return (
    <Provider store={store}>
      <ViewComp
        appId={appId}
        config={{
          ...config,
          allowOpenRecord,
        }}
        authRefreshTime={authRefreshTime}
        showPageTitle={showPageTitle}
        chartId={chartId}
        maxCount={maxCount}
        showHeader={showHeader}
        showAsSheetView={showAsSheetView}
        showControlIds={showControlIds}
        headerLeft={headerLeft}
        headerRight={headerRight}
        filtersGroup={filtersGroup}
      />
    </Provider>
  );
}

export default forwardRef(SingleView);

SingleView.propTypes = {
  showPageTitle: bool,
  showHeader: bool,
  showAsSheetView: bool,
  config: shape({}),
  headerLeft: element,
  headerRight: element,
  maxCount: number,
  appId: string,
  showControlIds: arrayOf(string),
  filtersGroup: arrayOf(shape({})),
  worksheetId: string,
  viewId: string,
  chartId: string,
};
