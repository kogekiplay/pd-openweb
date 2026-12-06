import { forwardRef, useEffect, useImperativeHandle, useMemo } from 'react';
import type { ForwardedRef, ReactNode } from 'react';
import { Provider } from 'react-redux';
import { updateBase } from 'mobile/RecordList/redux/actions';
import { configureStore } from 'src/redux/configureStore';
import ViewComp from './ViewComp';

interface SingleViewProps {
  singleAppId?: string | undefined;
  appId?: string | undefined;
  viewId?: string | undefined;
  worksheetId?: string | undefined;
  maxCount?: number | undefined;
  showHeader?: boolean | undefined;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  filtersGroup?: unknown;
  showPageTitle?: boolean | undefined;
  config?: object | undefined;
  [key: string]: unknown;
}
type Store = ReturnType<typeof configureStore>;

function SingleView(props: SingleViewProps, ref: ForwardedRef<Pick<Store, 'dispatch' | 'getState'>>) {
  const {
    singleAppId,
    appId,
    viewId,
    worksheetId,
    maxCount,
    showHeader,
    headerLeft,
    headerRight,
    filtersGroup,
    showPageTitle,
    config = {},
  } = props;

  const store = useMemo(configureStore, []);

  useEffect(() => {
    store.dispatch(
      updateBase({
        appId,
        singleAppId: singleAppId || appId,
        viewId,
        worksheetId,
        maxCount,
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
        config={config}
        showHeader={showHeader}
        headerLeft={headerLeft}
        headerRight={headerRight}
        filtersGroup={filtersGroup}
        showPageTitle={showPageTitle}
      />
    </Provider>
  );
}

export default forwardRef(SingleView);
