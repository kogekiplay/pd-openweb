import type { ComponentProps } from 'react';
import { Provider } from 'react-redux';
import { Dialog, FunctionWrap } from 'ming-ui';
import { GlobalStoreProvider } from 'src/common/GlobalStore';
import store from 'src/redux/configureStore';

type EditWorksheetProps = Omit<ComponentProps<typeof import('../index').default>, 'isDialog' | 'handleClose'> & {
  onClose?: () => void;
};

export default function dialogEditWorksheet(props: EditWorksheetProps) {
  const width = window.innerWidth - 32 * 2 > 1600 ? 1600 : window.innerWidth - 32 * 2;

  import('../index').then(module => {
    const Container = module.default;

    const Content = (contentProps: typeof props & { onClose: () => void }) => (
      <Dialog
        width={width}
        className="DialogWidgetConfig"
        overlayClosable={false}
        visible
        type="fixed"
        title={null}
        footer={null}
      >
        <Provider store={store}>
          <GlobalStoreProvider>
            <Container {...contentProps} isDialog handleClose={() => contentProps.onClose()} />
          </GlobalStoreProvider>
        </Provider>
      </Dialog>
    );

    FunctionWrap(Content, { ...props });
  });
}
