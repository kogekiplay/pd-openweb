import { useState } from 'react';
import styled from 'styled-components';
import { Icon, UserHead } from 'ming-ui';
import SelectUser from 'mobile/components/SelectUser';

const UsersCon = styled.div`
  position: relative;
  .addBtn {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--color-background-secondary);
    font-size: 22px;
    color: var(--color-text-tertiary);
    &::after {
      content: '';
      position: absolute;
      top: -4px;
      right: -4px;
      bottom: -4px;
      left: -4px;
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
  height: 32px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-pill);
  margin: 0 var(--space-2) 10px 0;
  padding-right: var(--space-3);
  display: flex;
  align-items: center;
  width: max-content;
  .userAvatar {
    border-radius: 50%;
  }
  .userName {
    font-size: 15px;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
    margin: 0 var(--space-5) 0 var(--space-2);
    vertical-align: middle;
    display: inline-block;
    max-width: calc(100% - 69px);
  }
  .icon-close {
    min-width: 36px;
    min-height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: -2px -10px;
  }
`;

type User = { avatar?: string | undefined; accountId: string; fullname?: string | undefined };
type UsersProps = {
  projectId: string | null;
  createAccount?: User | null | undefined;
  onChange: (user: User | null | undefined) => void;
};

export default (props: UsersProps) => {
  const { projectId, createAccount, onChange } = props;
  const [showSelectUser, setShowSelectUser] = useState(false);

  const onSave = (users: User[]) => {
    onChange(users[0]);
  };

  const pickUser = () => {
    setShowSelectUser(true);
  };

  return (
    <div className="flexColumn mBottom20">
      <div className="Font14 bold mBottom15">{_l('发起人')}</div>
      <UsersCon>
        {createAccount ? (
          <UserItem>
            <UserHead
              className="userAvatar InlineBlock"
              user={{
                userHead: createAccount.avatar,
                accountId: createAccount.accountId,
              }}
              size={32}
              projectId={projectId}
            />
            <span className="userName">{createAccount.fullname}</span>
            <Icon icon="close" onClick={() => onChange(null)} />
          </UserItem>
        ) : (
          <span className="addBtn" onClick={pickUser}>
            <Icon icon="add" />
          </span>
        )}
      </UsersCon>
      {showSelectUser && (
        <SelectUser
          projectId={projectId}
          visible={true}
          type="user"
          userType={1}
          onlyOne={true}
          advancedSetting={{}}
          onClose={() => setShowSelectUser(false)}
          onSave={onSave}
        />
      )}
    </div>
  );
};
