import React, { useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import { bool, func, number, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, MdLink, Menu, MenuItem, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { FlexSpacer, VerticalMiddle } from 'worksheet/components/Basics';

const GroupItemLink = styled(MdLink)`
  display: block;
  &.draggingItem > div {
    background: var(--color-background-disabled);
  }
  &.isDragging:not(.draggingItem) {
    transition: ease 0.3s;
  }
`;

const GroupItemCon = styled.div`
  display: block;
  color: var(--color-text-title);
  font-size: var(--font-md);
  cursor: pointer;
  height: 36px;
  padding: 0 14px;
  margin: 0 -14px;
  border-radius: var(--radius-sm);
  background: var(--color-background-primary);
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif,
    'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
  .name {
    margin-right: var(--space-1);
  }
  .operate {
    display: none;
  }
  .num {
    min-width: 18px;
    text-align: center;
  }
  .star {
    &.isMarked,
    &:hover {
      color: var(--color-yellow-dark) !important;
    }
  }
  .visibleStar {
    color: var(--color-yellow-dark);
  }
  &.hover:not(.isDragging),
  &:hover:not(.isDragging) {
    .name {
      max-width: 88px;
    }
    .operate {
      display: flex;
    }
    .num {
      display: none;
    }
    .visibleStar {
      display: none;
    }
  }
  &.hover:not(.isDragging):not(.active),
  &:hover:not(.isDragging):not(.active) {
    background-color: var(--color-background-hover);
  }
  &.active {
    /* 文字用深一档（同 SideNav）：主题色压 10% 同色浅底最低只有 3.40。
       下面的 .fontIcon / svg 是图标，走非文本的 3:1，保持主题色原色。 */
    color: ${({ textColor, themeColor }) => textColor || themeColor};
    background-color: ${({ activeColor }) => activeColor};
    .fontIcon {
      color: ${({ themeColor }) => `${themeColor} !important`};
    }
    :not(.pd-lucide-icon) > svg {
      fill: ${({ themeColor }) => themeColor};
    }
    .name {
      font-weight: 500;
    }
  }
  > div {
    height: 100%;
  }
`;

const MenuWrap = styled(Menu)`
  position: relative !important;
  overflow: auto;
  padding: 6px 0 !important;
  width: 200px !important;
  .ming.MenuItem.red .Item-content {
    color: var(--color-error-text) !important;
    .Icon {
      color: var(--color-error) !important;
    }
  }
`;

const MenuItemWrap = styled(MenuItem)`
  .Item-content {
    padding-left: 47px !important;
  }
`;

const MoreBtnCon = styled(VerticalMiddle)`
  display: inline-flex;
  border-radius: var(--radius-circle);
  justify-content: center;
  width: 24px;
  height: 24px;
  &:hover {
    background: var(--color-background-hover);
  }
`;

const GroupItemIcon = styled(SvgIcon)`
  font-size: 0px;
  margin-right: var(--space-2);
`;

type GroupItemProps = {
  hasManageAppAuth?: boolean | undefined;
  isDragging?: boolean | undefined;
  activeGroupId?: string | undefined;
  projectId?: string | undefined;
  className?: string | undefined;
  active?: boolean | undefined;
  itemType?: string | undefined;
  id?: string | undefined;
  to?: React.ComponentProps<typeof MdLink>['to'];
  groupType?: number | undefined;
  fontIcon?: string | undefined;
  icon?: string | undefined;
  iconUrl?: string | undefined;
  name?: React.ReactNode;
  count?: number | undefined;
  isMarked?: boolean | undefined;
  onClick?: React.MouseEventHandler<HTMLDivElement> | undefined;
  onEdit?: ((id: string) => void) | undefined;
  onDelete?: ((id: string, groupType: number) => void) | undefined;
  onMark?: ((id: string) => void) | undefined;
  dashboardColor: { themeColor?: string; textColor?: string; activeColor?: string };
};

export default function GroupItem(props: GroupItemProps) {
  const {
    hasManageAppAuth,
    isDragging,
    activeGroupId,
    projectId,
    className,
    active,
    itemType,
    id,
    to,
    groupType,
    fontIcon,
    icon,
    iconUrl,
    name,
    count,
    isMarked,
    onClick = () => {},
    onEdit = () => {},
    onDelete = () => {},
    onMark = () => {},
    dashboardColor,
  } = props;
  // 必须给初值 false：不给的话状态类型被推成 undefined，setX(true/false) 全是 TS2345。
  // 运行时等价——每个传 popupVisible 的站点都把 onPopupVisibleChange 接回了 state
  // （否则 undefined→false 会把 Trigger 从非受控切成受控、弹层再也打不开）。
  // rc-trigger 5 给回调补上准确类型之后才暴露出来。
  const [menuVisible, setMenuVisible] = useState(false);
  const content = (
    <GroupItemCon
      themeColor={dashboardColor.themeColor}
      textColor={dashboardColor.textColor}
      activeColor={dashboardColor.activeColor}
      className={cx('appGroupNavItem', className, {
        hover: menuVisible,
        isDragging,
        active:
          active ||
          (activeGroupId &&
            activeGroupId === id &&
            (location.hash.startsWith('#star') ? itemType === 'star' : itemType !== 'star')),
      })}
      onClick={onClick}
    >
      <VerticalMiddle>
        {fontIcon ? (
          <Icon icon={fontIcon} className="fontIcon Font16 textSecondary mRight8" />
        ) : (
          <GroupItemIcon
            size={18}
            url={iconUrl || `${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`}
            fill="var(--color-text-secondary)"
          />
        )}
        <span className="name ellipsis">{name}</span>
        {!_.includes(['static'], itemType) && (
          <React.Fragment>
            <FlexSpacer />
            <VerticalMiddle
              className="operate stopPropagation"
              onClick={e => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              {(groupType === 0 || (groupType === 1 && hasManageAppAuth)) && itemType !== 'star' && (
                <Trigger
                  popupVisible={menuVisible}
                  onPopupVisibleChange={setMenuVisible}
                  action={['click']}
                  popupAlign={{
                    points: ['tl', 'bl'],
                    overflow: { adjustY: true },
                  }}
                  popup={
                    <MenuWrap>
                      <MenuItemWrap
                        onClick={() => {
                          setMenuVisible(false);
                          onEdit(id!);
                        }}
                        icon={<Icon icon="edit" className="Font18 mLeft5" />}
                      >
                        {_l('编辑')}
                      </MenuItemWrap>
                      <MenuItemWrap
                        className="red"
                        icon={<Icon icon="trash" className="Font18 mLeft5" />}
                        onClick={() => {
                          setMenuVisible(false);
                          onDelete(id!, groupType);
                        }}
                      >
                        {_l('删除')}
                      </MenuItemWrap>
                    </MenuWrap>
                  }
                >
                  <MoreBtnCon>
                    <Icon icon="more_horiz" className="Font18 textTertiary Hand" />
                  </MoreBtnCon>
                </Trigger>
              )}

              <Tooltip placement="right" title={isMarked ? _l('取消标星') : _l('标星')}>
                <Icon
                  icon={isMarked ? 'task-star' : 'star_outline'}
                  className={cx('star Font18 textTertiary mLeft5 stopPropagation', {
                    isMarked,
                  })}
                  onClick={() => onMark(id!)}
                />
              </Tooltip>
            </VerticalMiddle>
            {itemType !== 'star' && count !== 0 && <span className="num textTertiary">{count}</span>}
            {itemType !== 'star' && isMarked && <Icon icon="task-star" className="visibleStar Font18 mLeft8" />}
          </React.Fragment>
        )}
      </VerticalMiddle>
    </GroupItemCon>
  );

  if (id || to) {
    return (
      <GroupItemLink
        className={cx({ isDragging })}
        to={to || `/app/my/group/${projectId}/${groupType}/${id}${itemType === 'star' ? '#star' : ''}`}
      >
        {content}
      </GroupItemLink>
    );
  } else {
    return content;
  }
}

GroupItem.propTypes = {
  className: string,
  itemType: string,
  id: string,
  groupType: number,
  icon: string,
  fontIcon: string,
  iconUrl: string,
  count: number,
  isMarked: bool,
  onClick: func,
  onEdit: func,
  onDelete: func,
  onMark: func,
};
