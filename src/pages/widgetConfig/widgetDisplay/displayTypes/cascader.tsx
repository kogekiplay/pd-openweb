import { Icon } from 'ming-ui';
import { CommonDisplay } from '../../styled';

export default function Area() {
  return (
    <CommonDisplay className="select">
      <span>{_l('请选择')}</span>
      <Icon icon="arrow-down-border" />
    </CommonDisplay>
  );
}
