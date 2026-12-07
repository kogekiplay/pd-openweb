import { Tooltip } from 'ming-ui/antd-components';
import Icon from './Icon';

export interface UpgradeIconProps {
  className?: string | undefined;
}

export default function UpgradeIcon(props: UpgradeIconProps) {
  const { className } = props;

  return (
    <Tooltip placement="right" title={_l('当前版本无法使用此功能，请购买或者升级')}>
      <Icon
        icon="auto_awesome"
        className={className ? `Font16 mLeft6 Hand ${className}` : 'Font16 mLeft6 Hand'}
        style={{ color: 'var(--color-warning)' }}
      />
    </Tooltip>
  );
}
