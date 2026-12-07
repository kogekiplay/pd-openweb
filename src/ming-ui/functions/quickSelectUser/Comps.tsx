import { Fragment, useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import PersonalStatus from 'src/pages/chat/components/MyStatus/PersonalStatus';
import styled from 'src/utils/typedStyled';
import dialogSelectUser from '../dialogSelectUser';
import { openManageOftenUserDialog } from '../dialogSelectUser/GeneralSelect/ManageOftenUserDialog';
import type { SearchProps, UserItemProps, UserListProps } from './types';

export const Con = styled.div`
  overflow: hidden;
  width: 360px;
  background-color: var(--color-background-card);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  .moduleName {
    color: var(--color-text-tertiary);
    font-size: var(--font-sm);
    margin: 10px var(--space-4);
  }
  .searchUser {
  }
`;

export const Content = styled.div`
  height: 328px;
  overflow: auto;
  hr {
    margin: var(--space-3) 7px;
    border: none;
    border-top: 1px solid var(--color-border-secondary);
  }
  .moreBtn {
    color: var(--color-primary-text);
    cursor: pointer;
    padding: var(--space-1) 0 0 var(--space-4);
  }
`;

export const UserItemCon = styled.div`
  height: 44px;
  padding: 0 var(--space-4);
  display: flex;
  align-items: center;
  cursor: pointer;
  .userHead {
    margin-right: var(--space-3);
  }
  .text {
    overflow: hidden;
  }
  .name {
    color: var(--color-text-title);
    font-size: var(--font-sm);
  }
  .description {
    color: var(--color-text-tertiary);
    font-size: var(--font-xs);
    .splitter {
      margin: 0 6px;
    }
  }
  &.focused,
  &:hover {
    background: var(--color-background-hover);
  }
`;

export const UserListCon = styled.div`
  .empty {
    margin: 100px auto;
    text-align: center;
    color: var(--color-text-disabled);
  }
`;

export const SearchUsers = styled.div`
  display: flex;
  align-items: center;
  padding: 0 var(--space-4);
  height: 36px;
  margin: 6px 0;
  border-bottom: 1px solid transparent;
  &:focus-within {
    border-bottom-color: var(--color-primary);
  }
  .search {
    font-size: var(--font-xl);
    color: var(--color-text-disabled);
    margin-right: var(--space-1);
  }
  .close {
    font-size: var(--font-lg);
    color: var(--color-text-tertiary);
    margin: 0 var(--space-1);
    cursor: pointer;
  }
  .openAddress {
    font-size: var(--font-xl);
    color: var(--color-text-secondary);
    cursor: pointer;
    &:hover {
      color: var(--color-primary-text);
    }
  }
  input {
    flex: 1;
    line-height: 36px;
    outline: none;
    border: none;
    margin-right: var(--space-3);
    color: var(--color-text-primary);
    background: transparent;
    &::placeholder {
      color: var(--color-text-disabled);
    }
  }
`;

export function UserItem(props: UserItemProps) {
  const { className, notShowCurrentUserName, user, type, onClick, appId, projectId, select = false } = props;
  const { accountId, phone, fullname, job, department, onStatusOption } = user;

  return (
    <UserItemCon className={cx('flexRow userItem ', { select }, className)} onClick={onClick}>
      <UserHead
        className="userHead"
        user={{
          userHead: user.avatarSmall || user.avatar,
          accountId: accountId,
        }}
        appId={appId}
        size={28}
        projectId={projectId}
      />
      <div className="flex flexColumn text">
        <div className="flexRow">
          <div className="name ellipsis" title={fullname}>
            {notShowCurrentUserName && accountId === md.global.Account.accountId ? _l('我自己') : fullname}
          </div>
          {/* 我自己不显示个人状态 */}
          {!(notShowCurrentUserName && accountId === md.global.Account.accountId) && onStatusOption && (
            <PersonalStatus
              className="mLeft3 flexRow alignItemsCenter"
              onlyEmoji
              accountId={accountId}
              onStatusOption={onStatusOption}
            />
          )}
        </div>
        <div
          className="description ellipsis"
          title={type === 'external' ? phone : [department, job].filter(_.identity).join(' | ')}
        >
          {type === 'external'
            ? phone
            : [department, job].filter(_.identity).map((text, i) => (
                <Fragment key={i}>
                  {i !== 0 && <span className="splitter">|</span>}
                  {text}
                </Fragment>
              ))}
        </div>
      </div>
      {select && <Icon icon="done" className="Font12 textTertiary" />}
    </UserItemCon>
  );
}

export function UserList(props: UserListProps) {
  const {
    keywords,
    activeIndex,
    loading,
    list,
    type,
    showMore,
    limitNum = 2,
    onSelect,
    appId,
    projectId,
    showManageBtn = false,
    onClose = () => {},
    onShowMore = () => {},
  } = props;

  const hasManageBtn = showManageBtn && !window.isPublicApp && !md.global.Account.isPortal;
  const [isShowMore, setIsShowMore] = useState(false);
  const [select, setSelect] = useState<string[]>([]);

  const openManageDialog = () => {
    openManageOftenUserDialog({
      userOptions: { projectId },
      dialogSelectUser: dialogSelectUser,
    });
    onClose(true);
  };

  return (
    <UserListCon>
      {!!list.length &&
        (showMore && !isShowMore ? list.slice(0, limitNum) : list).map((user, i) => (
          <UserItem
            notShowCurrentUserName
            className={cx({ focused: activeIndex === i })}
            select={select.includes(user.accountId)}
            user={user}
            type={type}
            key={i}
            appId={appId}
            projectId={projectId}
            onClick={() => {
              onSelect(user);
              setSelect(select.concat(user.accountId));
            }}
          />
        ))}
      {!loading && !list.length && (
        <div className="empty">
          {!keywords ? _l('暂无成员') : _l('没有搜索结果')}
          {hasManageBtn && (
            <div>
              {_l('您也可以')}
              <span className="colorPrimary Hand hoverColor mLeft4" onClick={openManageDialog}>
                {_l('管理最常协作人员')}
              </span>
            </div>
          )}
        </div>
      )}
      {showMore && !isShowMore && list.length > limitNum && (
        <div
          className="moreBtn"
          onClick={() => {
            setIsShowMore(true);
            onShowMore(true);
          }}
        >
          {_l('更多')}
        </div>
      )}
    </UserListCon>
  );
}

export function Search(props: SearchProps) {
  const { type, keywords, setKeywords, parentProps, onSelect, onClose, isHidAddUser, onKeyDown = () => {} } = props;
  const SelectUserSettings = parentProps.SelectUserSettings || { ...parentProps };
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);
  return (
    <SearchUsers>
      <Icon icon="search" className="search" />
      <input
        name="quickSelectUserComps"
        className="searchInput"
        autoComplete="off"
        ref={inputRef}
        type="text"
        value={keywords}
        placeholder={type === 'external' ? _l('请输入姓名、手机') : _l('输入姓名、手机、邮箱或工号均可搜索')}
        onChange={e => setKeywords(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {keywords && <Icon icon="cancel" className="close" onClick={() => setKeywords('')} />}
      {!isHidAddUser && type !== 'external' && type !== 'range' && (
        <Tooltip zIndex={10002} placement="bottom" title={_l('从通讯录中选择')}>
          <Icon
            icon="topbar-addressList"
            className="openAddress"
            onClick={e => {
              e.stopPropagation();
              SelectUserSettings.includeUndefinedAndMySelf = parentProps.includeUndefinedAndMySelf;
              SelectUserSettings.includeSystemField = parentProps.includeSystemField;
              SelectUserSettings.prefixAccountIds = parentProps.prefixAccountIds;
              SelectUserSettings.filterOtherProject = parentProps.filterOtherProject;
              SelectUserSettings.selectedAccountIds = parentProps.selectedAccountIds;

              if (!SelectUserSettings.callback) {
                SelectUserSettings.callback = onSelect;
              }

              dialogSelectUser({
                SelectUserSettings,
                onCancel: onClose,
                fromAdmin: parentProps.fromAdmin,
              });
              onClose(true);
            }}
          />
        </Tooltip>
      )}
    </SearchUsers>
  );
}

const TabsCon = styled.div`
  display: flex;
  background-color: var(--color-background-disabled);
  color: var(--color-text-secondary);
  .tab {
    cursor: pointer;
    flex: 1;
    text-align: center;
    line-height: 32px;
    font-weight: 500;
    &:hover {
      color: var(--color-primary-text);
    }
    &.active {
      color: var(--color-primary-text);
      background: var(--color-background-primary);
    }
  }
`;

export function Tabs(props: { active?: number | undefined; onActive: (tab: number) => void }) {
  const { active = 0, onActive } = props;
  return (
    <TabsCon>
      {[
        { key: 0, text: _l('常规') },
        { key: 1, text: _l('外部门户') },
      ].map((item, index) => (
        <span key={index} className={`tab ${item.key === active ? 'active' : ''}`} onClick={() => onActive(item.key)}>
          {item.text}
        </span>
      ))}
    </TabsCon>
  );
}
