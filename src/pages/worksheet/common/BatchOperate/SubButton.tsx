import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Icon, Menu, MenuItem, VCenterIconText } from 'ming-ui';
import IconText from 'worksheet/components/IconText';
import type { ComponentProps, ReactNode } from 'react';

const Con = styled.div`
  display: inline-block;
  .dropIcon {
  }
`;

interface SubButtonProps extends Omit<ComponentProps<'div'>, 'children'> {
  text?: ReactNode;
  icon?: string | undefined;
  children?: ReactNode;
  popupAlign?: ComponentProps<typeof Trigger>['popupAlign'];
  list?: { icon: string; text: ReactNode; onClick: () => void }[] | undefined;
}

export default function SubButton(props: SubButtonProps) {
  const { text, icon, children, popupAlign, list = [], ...rest } = props;
  const [popupVisible, setPopupVisible] = useState(false);
  return (
    <Con {...rest}>
      <Trigger
        popupVisible={popupVisible}
        action={['click']}
        popupAlign={
          popupAlign || {
            points: ['tl', 'bl'],
            overflow: { adjustX: true, adjustY: true },
          }
        }
        popup={
          <Menu className="Relative" style={{ width: 140 }} onClickAway={() => setPopupVisible(false)}>
            {list.map((item, key) => (
              <MenuItem
                key={key}
                onClick={() => {
                  item.onClick();
                  setPopupVisible(false);
                }}
              >
                <VCenterIconText
                  icon={item.icon}
                  iconSize={18}
                  iconStyle={{ position: 'static', height: '1em' }}
                  text={item.text}
                  textSize={13}
                />
              </MenuItem>
            ))}
          </Menu>
        }
        // 原来这里写的是 onPopupVisible={setPopupVisible}（正确名是 onPopupVisibleChange），
        // rc-trigger 从来不认，一直是死的。删掉而不改名：关闭本来就由上面 Menu 的
        // onClickAway 和各 MenuItem 负责，改名会多一条回调路径，属于行为变更。
      >
        <div
          onClick={() => {
            setPopupVisible(true);
          }}
        >
          {children || (
            <IconText
              icon={icon}
              text={
                <span>
                  {text} <Icon icon="arrow-down-border" className="dropIcon" />
                </span>
              }
            />
          )}
        </div>
      </Trigger>
    </Con>
  );
}
