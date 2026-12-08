import functionWrap from 'ming-ui/components/FunctionWrap';
import retryableComponent from 'src/utils/retryableComponent';
import type { BatchSetProps } from './BatchSetDialog';

export { directionData, showTypeData } from './batchSetOptions';

const BatchSetDialog = retryableComponent(
  () => import(/* webpackChunkName: "worksheet-batch-column-settings" */ './BatchSetDialog'),
  { dismiss: props => props.onClose() },
);

export default function BatchSet(props: BatchSetProps) {
  return props.visible ? (
    <div className="Fixed" style={{ bottom: 0, zIndex: 1100 }}>
      <BatchSetDialog {...props} />
    </div>
  ) : null;
}

export const renderBatchSetDialog = (props: BatchSetProps) => functionWrap(BatchSet, props);
