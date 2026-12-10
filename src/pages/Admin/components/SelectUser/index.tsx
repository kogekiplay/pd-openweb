import { Select } from 'antd';
import type { CSSProperties } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { dialogSelectUser } from 'ming-ui/functions';
import dialogSelectExternalUser from 'ming-ui/functions/dialogSelectExternalUser';

const OptionItem = styled.div`
  display: flex;
  align-items: center;
  .iconWrap {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    color: var(--color-white);
  }
`;

interface SelectedUser {
  accountId?: string | undefined;
  fullname?: string | undefined;
}

interface SelectUserProps {
  projectId?: string | undefined;
  appId?: string | undefined;
  userInfo?: SelectedUser[] | undefined;
  changeData?: { callback(users: SelectedUser[]): void }['callback'] | undefined;
  className?: string | undefined;
  unique?: boolean | undefined;
  placeholder?: string | undefined;
  isAdmin?: boolean | undefined;
  maxCount?: number | undefined;
  style?: CSSProperties | undefined;
  containWorkflow?: boolean | undefined;
  containExternalUser?: boolean | undefined;
}

export default function SelectUser(props: SelectUserProps) {
  const {
    projectId,
    appId,
    userInfo = [],
    changeData = () => {},
    className,
    unique = false,
    placeholder,
    isAdmin = false,
    maxCount,
    style = {},
    containWorkflow = false,
    containExternalUser = false,
  } = props as SelectUserProps & { projectId: string };
  const chooseUserType = containWorkflow || containExternalUser;

  const updateUsers = (data: SelectedUser[]) => {
    if (maxCount && data.length > maxCount) {
      alert(_l('超过最大选择人数'), 2);
      return;
    }
    changeData(data);
  };

  const handleSelectUser = () => {
    dialogSelectUser({
      fromAdmin: isAdmin,
      SelectUserSettings: {
        projectId,
        dataRange: 2,
        filterAll: true,
        filterFriend: true,
        filterOthers: true,
        filterOtherProject: true,
        filterResigned: false,
        unique: unique,
        selectedAccountIds: userInfo.map(item => item.accountId!),
        callback: updateUsers,
      },
    });
  };

  return (
    <Select
      className={className!}
      value={
        userInfo.some(item => item.accountId === 'user-workflow')
          ? 'workflow'
          : userInfo.map(item => item.fullname).join(',') || null
      }
      placeholder={placeholder || _l('搜索用户')}
      allowClear
      style={style}
      suffixIcon={<Icon icon="person" className="Font16" />}
      onChange={value => {
        if (value === 'addressBook') handleSelectUser();
        else if (value === 'externalUser') dialogSelectExternalUser({ projectId, appId, unique, onOk: updateUsers });
        else if (value === 'workflow') changeData([{ accountId: 'user-workflow' }]);
        else changeData([]);
      }}
      {...(!chooseUserType
        ? {
            open: false,
            onClick: event => {
              if (!(event.target instanceof Element) || !event.target.closest('.ant-select-clear')) handleSelectUser();
            },
            onKeyDown: event => {
              if (event.key === 'Enter' && !event.repeat) handleSelectUser();
            },
          }
        : {
            options: [
              {
                text: containExternalUser ? _l('组织用户') : _l('通讯录'),
                value: 'addressBook',
                icon: 'topbar-addressList',
                color: 'var(--color-success)',
              },
              ...(containExternalUser ? [{ text: _l('外部门户用户'), value: 'externalUser' }] : []),
              ...(containWorkflow
                ? [{ text: _l('工作流'), value: 'workflow', icon: 'workflow', color: 'var(--color-primary)' }]
                : []),
            ].map(item => ({
              ...item,
              label:
                'icon' in item && !containExternalUser ? (
                  <OptionItem>
                    <div
                      className="iconWrap flexRow alignItemsCenter justifyContentCenter"
                      style={{ backgroundColor: item.color }}
                    >
                      <Icon icon={item.icon} className="Font14" />
                    </div>
                    <div className="mLeft8">{item.text}</div>
                  </OptionItem>
                ) : (
                  item.text
                ),
            })),
          })}
    />
  );
}
