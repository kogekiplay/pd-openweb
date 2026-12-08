import ClickAway from 'ming-ui/components/ClickAway';
import retryableComponent from 'src/utils/retryableComponent';

export interface RoleSelectProps {
  id: string;
  appId: string;
  handleClose: () => void;
  roleSelectValue?: ReadonlyArray<{ roleId?: string | undefined }> | undefined;
  permissionType?: number | undefined;
  visible: boolean;
}

const RoleSelectPanel = retryableComponent(
  () => import(/* webpackChunkName: "worksheet-debug-role-panel" */ './RoleSelectPanel'),
  { dismiss: props => props.handleClose() },
);

function RoleSelect(props: RoleSelectProps) {
  return props.visible ? <RoleSelectPanel {...props} /> : null;
}

export default ClickAway.wrap(RoleSelect);
