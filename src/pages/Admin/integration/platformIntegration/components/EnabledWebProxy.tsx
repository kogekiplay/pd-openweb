import { Fragment } from 'react';
import { Checkbox, Icon } from 'ming-ui';
import Tooltip from 'ming-ui/antd-components/Tooltip';

export interface EnabledWebProxyProps {
  isProxy: boolean;
  handleChangeProxy?: ((value: boolean) => void) | undefined;
}

export default function EnabledWebProxy(props: EnabledWebProxyProps) {
  const { isProxy, handleChangeProxy = () => {} } = props;

  if (!window.platformENV.isOverseas && !window.platformENV.isLocal) {
    return null;
  }

  return (
    <Fragment>
      <div className="flex"></div>
      <div className="flexRow alignItemsCenter">
        <Checkbox checked={isProxy} onClick={(checked: boolean) => handleChangeProxy(checked)} />
        <span className="Font13 Normal">{_l('开启网络代理')}</span>
        <Tooltip title={_l('需在平台管理-安全中配置网络代理信息')}>
          <Icon icon="info_outline" className="Font18 textTertiary mLeft10 mRight20" />
        </Tooltip>
      </div>
    </Fragment>
  );
}
