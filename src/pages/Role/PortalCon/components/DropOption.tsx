import React, { useState } from 'react';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Icon, Menu, MenuItem } from 'ming-ui';

const MenuWrap = styled(Menu)`
  width: auto !important;
`;
const MenuItemWrap = styled(MenuItem)``;
const RedMenuItemWrap = styled(MenuItemWrap)`
  .Item-content {
    color: var(--color-error-text) !important;
    .Icon {
      color: var(--color-error) !important;
    }
  }
`;

interface DropOptionItem {
  type?: string | undefined;
  text?: React.ReactNode;
  showLine?: boolean | undefined;
}

interface DropOptionProps<T extends object> {
  key?: React.Key | undefined;
  dataList: T[];
  popupAlign?: import('@rc-component/trigger').TriggerProps['popupAlign'];
  showHeader?: (() => React.ReactNode) | undefined;
  onAction: (option: T) => void;
  iconType?: string | undefined;
}

export default function DropOption<T extends object>(props: DropOptionProps<T>) {
  const { key, dataList = [] } = props;
  const [optionShow, setOptionShow] = useState(false);

  if (dataList.length <= 0) {
    return null;
  }

  return (
    <Trigger
      popupVisible={optionShow}
      action={['click']}
      onPopupVisibleChange={optionShow => {
        setOptionShow(optionShow);
      }}
      key={key}
      popup={
        <MenuWrap className="Relative">
          {props.showHeader && props.showHeader()}
          {props.dataList.map((o, index) => {
            if ((o as DropOptionItem).type === 'err') {
              return (
                <RedMenuItemWrap
                  key={index}
                  onClick={(e: React.MouseEvent<HTMLElement>) => {
                    e.stopPropagation();
                    props.onAction(o);
                    setOptionShow(false);
                  }}
                >
                  {(o as DropOptionItem).text}
                </RedMenuItemWrap>
              );
            }

            return (
              <React.Fragment key={index}>
                {(o as DropOptionItem).showLine && (
                  <div
                    style={{ width: '100%', margin: '6px 0', borderTop: '1px solid var(--color-border-secondary)' }}
                  />
                )}
                <MenuItemWrap
                  onClick={(e: React.MouseEvent<HTMLElement>) => {
                    e.stopPropagation();
                    props.onAction(o);
                    setOptionShow(false);
                  }}
                >
                  {(o as DropOptionItem).text}
                </MenuItemWrap>
              </React.Fragment>
            );
          })}
        </MenuWrap>
      }
      getPopupContainer={() => document.body}
      popupClassName="optionTrigger"
      popupAlign={{
        points: ['tl', 'bl'],
        overflow: {
          adjustX: true,
          adjustY: true,
        },
      }}
    >
      <Icon
        className="TxtMiddle Hand moreop Font20"
        type={props.iconType || 'moreop'}
        onClick={(e: React.MouseEvent<HTMLElement>) => {
          e.stopPropagation();
        }}
      />
    </Trigger>
  );
}
