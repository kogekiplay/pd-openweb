import functionWrap from 'ming-ui/components/FunctionWrap';
import retryableComponent from 'src/utils/retryableComponent';

const SelectDialog = retryableComponent(() => import('./SelectDialog'), {
  dismiss: props => {
    if (typeof props['onClose'] === 'function') props['onClose']();
  },
});

export function selectRecords(props: Record<string, unknown> = {}) {
  functionWrap(SelectDialog, props);
}
