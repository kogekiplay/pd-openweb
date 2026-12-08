import { Icon } from 'ming-ui';
import { CommonDisplay } from '../../styled';

export default function Signature() {
  return (
    <CommonDisplay>
      <div className="intro">
        <Icon icon="e-signature" />
        <span>{_l('添加签名')}</span>
      </div>
    </CommonDisplay>
  );
}
