import retryableComponent from 'src/utils/retryableComponent';
import type { CreateNewProps } from './CreateNewDialog';

const CreateNewDialog = retryableComponent(
  () => import(/* webpackChunkName: "worksheet-create-item-dialog" */ './CreateNewDialog'),
  { dismiss: props => props.onCancel?.() },
);

export default function CreateNew(props: CreateNewProps) {
  return (
    <div className="Fixed" style={{ bottom: 0, zIndex: 1100 }}>
      <CreateNewDialog {...props} />
    </div>
  );
}
