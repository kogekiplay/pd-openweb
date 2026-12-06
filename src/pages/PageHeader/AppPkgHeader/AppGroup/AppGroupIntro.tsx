import { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { func, string } from 'prop-types';
import { Button, Icon } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import appGroupIntroPic from './images/appGroupIntro.gif';

interface AppGroupIntroProps {
  className?: string | undefined;
  addAppGroup: () => void;
  onClose: () => void;
}

const UnwrappedAppGroupIntro = class AppGroupIntro extends Component<AppGroupIntroProps, any> {
  static override propTypes = {
    className: string,
    addAppGroup: func,
    onClose: func,
  };
  static defaultProps = {
    addAppGroup: _.noop,
    onClose: _.noop,
  };
  override state = {};

  override componentDidMount() {
    document.body.addEventListener('keydown', this.closeWhenPressEsc);
  }

  override componentWillUnmount() {
    document.body && document.body.removeEventListener('keydown', this.closeWhenPressEsc);
  }

  override shouldComponentUpdate(nextProps: AppGroupIntroProps) {
    return this.props.className !== nextProps.className;
  }

  closeWhenPressEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.keyCode === 27) {
      this.props.onClose();
    }
  };
  handleCloseClick = (e: import('react').MouseEvent) => {
    e.stopPropagation();
    this.props.onClose();
  };

  override render() {
    const { addAppGroup, className } = this.props;
    return (
      <div className={cx('appGroupIntro', className)}>
        <div className="title">{_l('创建分组来管理工作表')}</div>
        <div className="explain">
          {_l(
            '当你的工作表数量变多时，你可以创建分组来分类管理工作表。分组将排列在顶部导航中，方便你在不同类型的工作表间快速切换',
          )}
        </div>
        <div className="introPic">
          <img src={appGroupIntroPic} alt={_l('应用分组介绍')} />
        </div>
        <div className="btnWrap">
          <Button
            size="small"
            style={{
              height: 36,
              padding: '0 var(--space-6)',
            }}
            onClick={(e: import('react').MouseEvent) => {
              e.stopPropagation();
              addAppGroup();
            }}
          >
            <Icon className="Font16" icon="add" />
            <span className="bold">{_l('添加分组')}</span>
          </Button>
        </div>
      </div>
    );
  }
};
const AppGroupIntro = ClickAway.wrap(UnwrappedAppGroupIntro);
export default AppGroupIntro;
