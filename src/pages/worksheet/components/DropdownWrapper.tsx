import React, { Component } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import ClickAway from 'ming-ui/components/ClickAway';
import './DropdownWrapper.less';

const ClickAwayable = ClickAway;
export interface DropdownWrapperState {
  visible: boolean;
}

export default class DropdownWrapper extends Component<any, DropdownWrapperState> {
  static override propTypes = {
    visible: PropTypes.bool,
    downElement: PropTypes.element,
  };
  constructor(props: object) {
    super(props);
    this.state = {
      visible: false,
    };
  }
  override render() {
    const { children, downElement, className, disabled } = this.props;
    const { visible } = this.state;
    return (
      <div className={cx(`dropdownWrapper ${className || ''}`, { active: visible, disabled })}>
        <div
          className="targetEle"
          onClick={() => {
            if (disabled) return;
            this.setState({
              visible: !visible,
            });
          }}
        >
          {children}
        </div>
        {visible && (
          <ClickAwayable
            className="aroundList"
            onClickAway={() => {
              this.setState({
                visible: false,
              });
            }}
          >
            {React.cloneElement(downElement, {
              hide: () => {
                this.setState({
                  visible: false,
                });
              },
            })}
          </ClickAwayable>
        )}
      </div>
    );
  }
}
