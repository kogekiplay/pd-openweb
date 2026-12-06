import { Component } from 'react';
import { Dropdown, Menu } from 'antd';
import cx from 'classnames';
import { motion } from 'motion/react';
import type { MotionValue } from 'motion/react';
import { bool, func, number, object } from 'prop-types';
import { Icon, MdLink } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import { navigateTo } from 'src/router/navigateTo';
import Content from './Content';
import './index.less';

const UnwrappedIndexSide = class IndexSide extends Component<any, any> {
  static override propTypes = {
    onClose: func,
    posX: number,
    motionX: object,
    visible: bool,
  };
  static defaultProps = {
    posX: -352,
  };

  override componentDidMount() {
    document.body && document.body.addEventListener('keydown', this.closeWhenPressEsc);
  }

  override componentWillUnmount() {
    document.body && document.body.removeEventListener('keydown', this.closeWhenPressEsc);
  }

  closeWhenPressEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.keyCode === 27) {
      (this.props as { onClose: () => void }).onClose();
    }
  };

  override render() {
    const { posX, motionX } = this.props as { posX: number; motionX?: MotionValue<number> };
    const body = (
      <>
        <div className="indexSideHeaderWrap">
          <MdLink className="homepageWrap" to={'/dashboard'}>
            <div className="homepage">
              <Icon icon="home_page" className="Font24" />
              <span>{_l('工作台')}</span>
            </div>
          </MdLink>
          <Dropdown
            trigger={['click']}
            placement="bottomRight"
            popupRender={() => (
              <Menu
                style={{
                  width: 120,
                }}
              >
                <Menu.Item onClick={() => navigateTo('/personal?type=system')}>{_l('偏好设置')}</Menu.Item>
              </Menu>
            )}
          >
            <div className="flexRow alignItemsCenter justifyContentCenter pointer moreWrap">
              <Icon className="textTertiary Font20" icon="more_horiz" />
            </div>
          </Dropdown>
        </div>
        <Content {...this.props} />
      </>
    );

    if (motionX) {
      return (
        <motion.div className={cx('indexSideWrap')} style={{ x: motionX }}>
          {body}
        </motion.div>
      );
    }

    return (
      <div
        className={cx('indexSideWrap')}
        style={{
          transform: `translate3d(${posX}px,0,0)`,
        }}
      >
        {body}
      </div>
    );
  }
};
const IndexSide = ClickAway.wrap(UnwrappedIndexSide);
export default IndexSide;
