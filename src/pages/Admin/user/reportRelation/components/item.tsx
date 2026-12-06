import { Component } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import Icon from 'ming-ui/components/Icon';
import OpList from './opList';
import User from './user';

export interface ItemState {
  isDisabled: boolean;
  showOpList: boolean;
}

export default class Item extends Component<any, ItemState> {
  static override propTypes = {
    id: PropTypes.string,
    name: PropTypes.string,
    add: PropTypes.func,
    remove: PropTypes.func,
    replace: PropTypes.func,
  };

  declare timer: ReturnType<typeof setTimeout> | null;

  constructor(props: Item['props']) {
    super(props);

    this.state = {
      isDisabled: (props as { status?: number | undefined }).status !== 1,
      showOpList: false,
    };
    this.timer = null;
  }

  renderOpList() {
    const toggleList = (flag?: boolean | undefined) => {
      if (flag === undefined) {
        this.setState({
          showOpList: !this.state.showOpList,
        });
      } else {
        this.setState({ showOpList: false });
      }
    };

    const { add, replace, remove } = this.props;
    const listProps = {
      toggleList: () => {
        toggleList(false);
      },
      showAddBtn: !this.state.isDisabled,
      add,
      replace,
      remove,
    };
    return (
      <div className="opList">
        <Icon
          icon="more_horiz"
          className="itemOperator"
          onClick={() => {
            toggleList();
          }}
        />
        {this.state.showOpList ? <OpList {...listProps} /> : null}
      </div>
    );
  }

  override render() {
    const { isHighLight, auth } = this.props;
    const { isDisabled } = this.state;
    const itemClassName = cx('node', {
      disabled: isDisabled,
      hoverBorderColorPrimary: !isDisabled,
      'bgColorPrimaryTransparent borderColorPrimary': isHighLight,
    });
    return (
      <div
        className="InlineBlock Relative pRight40 nodeWrapper"
        onMouseLeave={() => {
          this.setState({ showOpList: false });
        }}
      >
        <div className={itemClassName}>
          <User {...this.props} />
        </div>
        {auth ? this.renderOpList() : null}
      </div>
    );
  }
}
