import { useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, UserHead } from 'ming-ui';
import SelectUser from 'mobile/components/SelectUser';
import { getTabTypeBySelectUser } from 'src/pages/worksheet/common/WorkSheetFilter/util';

type SelectedUser = { accountId: string; id?: string; name?: string; fullname?: string; avatar?: string; [field: string]: any };

const UsersCon = styled.div`
  position: relative;
  .addBtn {
    position: relative;
    display: inline-block;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--color-background-secondary);
    text-align: center;
    line-height: 26px;
    font-size: var(--font-lg);
    color: var(--color-text-tertiary);
    &::after {
      content: '';
      position: absolute;
      inset: -5px;
    }
  }
  .rightArrow {
    position: absolute;
    right: 0;
    line-height: 26px;
    font-size: var(--font-lg);
    color: var(--color-text-placeholder);
  }
`;
const UserItem = styled.span`
  display: inline-block;
  height: 28px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-pill);
  margin: 0 var(--space-2) 10px 0;
  padding-right: 5px;
  max-width: 100%;
  line-height: 28px;
  .userAvatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
  }
  .userName {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
    margin: 0 var(--space-2) 0 var(--space-2);
    vertical-align: middle;
    display: inline-block;
    max-width: 180px;
  }
  .icon-close {
    position: relative;
    &::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
  }
`;

const emptyAvatar = _.get(md, 'global.FileStoreConfig.pictureHost')
  ? md.global.FileStoreConfig.pictureHost + '/UserAvatar/undefined.gif?imageView2/1/w/100/h/100/q/90'
  : '';

export default function Users(props: { values?: SelectedUser[]; [prop: string]: any }) {
  const { control, values = [], onChange = () => {}, projectId, appId, isMultiple, advancedSetting } = props;
  const { shownullitem, nullitemname, navshow, navfilters = '[]' } = advancedSetting;
  const [showSelectUser, setShowSelectUser] = useState(false);
  const staticAccounts = safeParse(navfilters)
    .map(safeParse)
    .map((v: SelectedUser) => ({
      accountId: v.id,
      fullname: v.name,
      avatar: v.avatar,
    }));

  const pickUser = () => {
    setShowSelectUser(true);
  };

  const onSave = (users: SelectedUser[]) => {
    onChange({ values: isMultiple ? _.uniqBy([...values, ...users], 'accountId') : users });
  };

  // 删除
  const deleteCurrentUser = (item: SelectedUser) => {
    onChange({ values: values.filter(v => v.accountId !== item.accountId) });
  };

  return (
    <div className="controlWrapper">
      <div className="Font14 bold mBottom15 controlName">{control.controlName}</div>
      <UsersCon>
        {values.map(item => {
          if (item.accountId === 'isEmpty' && !item.avatar && !item.fullname) {
            item.avatar = emptyAvatar;
            item.fullname = nullitemname || _l('为空');
          }

          return (
            <UserItem key={item.accountId}>
              {/* <img src={item.avatar} alt="" className="userAvatar" /> */}
              <UserHead
                className="userAvatar InlineBlock"
                user={{
                  userHead: item.avatar || emptyAvatar,
                  accountId: item.accountId,
                }}
                size={28}
                appId={appId}
                projectId={projectId}
              />
              <span className="userName">{item.fullname}</span>
              <Icon icon="close" onClick={() => deleteCurrentUser(item)} />
            </UserItem>
          );
        })}
        {((!isMultiple && _.isEmpty(values)) || isMultiple) && (
          <span className="addBtn" onClick={pickUser}>
            <Icon icon="add" />
          </span>
        )}
        {!isMultiple && !_.isEmpty(values) && (
          <Icon onClick={pickUser} icon="arrow-right-border" className="rightArrow" />
        )}
      </UsersCon>

      {showSelectUser && (
        <SelectUser
          projectId={projectId}
          visible={true}
          type="user"
          userType={getTabTypeBySelectUser(control)}
          appId={appId || ''}
          onlyOne={!isMultiple}
          advancedSetting={advancedSetting}
          onClose={() => setShowSelectUser(false)}
          onSave={onSave}
          staticAccounts={
            shownullitem === '1'
              ? [
                  {
                    avatar:
                      md.global.FileStoreConfig.pictureHost + '/UserAvatar/undefined.gif?imageView2/1/w/100/h/100/q/90',
                    fullname: nullitemname || _l('为空'),
                    accountId: 'isEmpty',
                  },
                ].concat(staticAccounts)
              : navshow === '2'
                ? staticAccounts
                : []
          }
        />
      )}
    </div>
  );
}
