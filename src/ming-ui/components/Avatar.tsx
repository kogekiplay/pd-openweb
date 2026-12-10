import { Component } from 'react';
import { Avatar as AntdAvatar } from 'antd';
import cx from 'classnames';
import PropTypes from 'prop-types';
import { normalizeFileUrl } from 'src/utils/fileUrl';

export interface AvatarProps {
  size?: number | undefined;
  shape?: string | undefined;
  src?: string | null | undefined;
  className?: string | undefined;
}

export default class Avatar extends Component<AvatarProps> {
  static override propTypes = {
    src: PropTypes.string,
    size: PropTypes.number,
    shape: PropTypes.string,
  };

  static defaultProps = {
    size: 36,
    shape: 'circle',
  };

  constructor(props: AvatarProps) {
    super(props);
  }

  override render() {
    const { src, shape = 'circle', size = 36, className } = this.props;
    const isSquare = shape === 'square';

    return (
      <AntdAvatar
        size={size}
        shape={isSquare ? 'square' : 'circle'}
        className={cx('avatarBox', className)}
        {...(isSquare ? {} : { style: { backgroundColor: 'var(--color-white)' } })}
        /* 头像地址可能是别的服务给的绝对 http 地址（工作流接口就是），
           生产是 https，会被当混合内容拦掉 —— 见 normalizeFileUrl。 */
        src={normalizeFileUrl(src) || `${md.global.FileStoreConfig.pictureHost}/UserAvatar/default.gif`}
        alt="avatar"
      />
    );
  }
}
