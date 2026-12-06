import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, Menu, MenuItem } from 'ming-ui';
import styled from 'src/utils/typedStyled';
import type { SaveButtonProps } from './detailTypes';

const Con = styled.div`
  display: flex;
  flex-direction: row;
  height: 32px;
  background: var(--color-background-primary);
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-border-secondary);
  color: var(--color-text-secondary);
  font-weight: bold;
  font-size: var(--font-sm);
  user-select: none;
  .content {
    flex: 1;
    line-height: 30px;
    padding: 0 var(--space-4);
  }
  &:not(.disabled) {
    .content {
      cursor: pointer;
    }
    &:hover {
      color: var(--color-primary-text);
      border-color: var(--color-primary);
    }
  }
  &.disabled {
    .content {
      cursor: not-allowed;
      color: var(--color-text-placeholder);
    }
  }
  &.hasDownList {
    .content {
      padding-right: var(--space-2);
    }
  }
`;

const DropdownIcon = styled.div`
  position: relative;
  display: inline-block;
  padding: 0 var(--space-3) 0 var(--space-2);
  cursor: pointer;
  text-align: center;
  line-height: 30px;
  .icon {
    font-size: var(--font-xs);
    color: var(--color-text-secondary);
  }
  &::before {
    content: '';
    height: 13px;
    position: absolute;
    left: 0px;
    top: 8.5px;
    border-left: 1px solid var(--color-border-secondary);
  }
  &:hover {
    .icon {
      color: var(--color-primary);
    }
  }
`;

export default function SaveButton(props: SaveButtonProps) {
  const { disabled, downList, onClick } = props;
  const [popupVisible, setPopupVisible] = useState<boolean | undefined>();
  const hasDownList = Array.isArray(downList) && !_.isEmpty(downList);
  const content = (
    <Con className={cx({ hasDownList, disabled })}>
      <div className="content" onClick={disabled ? undefined : onClick}>
        {_l('保存')}
      </div>
      {hasDownList && (
        <DropdownIcon onClick={() => setPopupVisible(true)}>
          <Icon icon="arrow-down" />
        </DropdownIcon>
      )}
    </Con>
  );

  if (hasDownList && downList) {
    return (
      <Trigger
        action={['click']}
        {...(popupVisible === undefined ? {} : { popupVisible })}
        popupAlign={{
          points: ['tr', 'br'],
          offset: [0, 4],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
        popup={
          <Menu className="Relative" style={{ width: 'auto' }}>
            {downList.map((item, i) => (
              <MenuItem
                key={i}
                disabled={item.disabled}
                onClick={() => {
                  if (item.disabled) {
                    return;
                  }

                  item.onClick();
                  setPopupVisible(false);
                }}
              >
                {item.name}
              </MenuItem>
            ))}
          </Menu>
        }
        onPopupVisibleChange={newVisible => {
          if (!newVisible) {
            setPopupVisible(false);
          }
        }}
      >
        {content}
      </Trigger>
    );
  }

  return content;
}
