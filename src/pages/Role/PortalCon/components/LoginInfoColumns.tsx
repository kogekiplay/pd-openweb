import { UserHead } from 'ming-ui';
import type { LogTab } from './LoginInfo.util';

type Account = {
  accountId?: string | undefined;
  fullname?: string | undefined;
  avatar?: string | undefined;
  appId?: string | undefined;
  projectId?: string | undefined;
};
type LogRow = {
  projectId?: string;
  date?: string;
  log?: Record<string, string>;
  operator?: Account;
  operationObject?: Account;
};

function AccountCell({
  account,
  fallback,
  appId,
  projectId,
}: {
  account?: Account | undefined;
  fallback?: string | undefined;
  appId: string;
  projectId?: string | undefined;
}) {
  const name = account?.fullname || fallback;
  return (
    <div className="flexRow alignItemsCenter">
      {account?.accountId && (
        <UserHead
          appId={account.appId || appId}
          projectId={account.projectId || projectId}
          size={24}
          user={{ userHead: account.avatar, accountId: account.accountId }}
        />
      )}
      <span className="ellipsis mLeft5" title={name}>
        {name}
      </span>
    </div>
  );
}

export function getLogColumns(tab: LogTab, appId: string) {
  const fromLog = (id: string, name: string, width: number) => ({
    id,
    name,
    width,
    render: (_: unknown, data: LogRow) => data.log?.[id],
  });
  const date = {
    id: 'date',
    name: tab === 'login' ? _l('登录时间') : _l('操作时间'),
    width: 170,
    render: (_: unknown, data: LogRow) => data.date,
  };
  if (tab === 'login') {
    return [
      {
        id: 'accountId',
        width: 170,
        name: _l('用户'),
        render: (_: unknown, data: LogRow) => (
          <AccountCell
            account={{
              accountId: data.log?.['accountId'],
              fullname: data.log?.['fullname'],
              avatar: data.log?.['avatar'],
            }}
            projectId={data.projectId}
            appId={appId}
          />
        ),
      },
      fromLog('mobilePhone', _l('手机号'), 150),
      fromLog('email', _l('邮箱'), 150),
      {
        ...fromLog('userAgent', _l('终端平台'), 170),
        render: (_: unknown, data: LogRow) => data.log?.['userAgent'] || data.log?.['operationType'],
      },
      fromLog('ip', _l('IP地址'), 150),
      date,
    ];
  }
  return [
    {
      id: 'operator',
      width: 170,
      name: _l('操作人'),
      render: (_: unknown, data: LogRow) => (
        <AccountCell
          account={
            data.operator?.accountId
              ? data.operator
              : { accountId: data.log?.['operatorId'], fullname: data.log?.['operatorName'] }
          }
          fallback={data.operator?.fullname || '-'}
          projectId={data.projectId}
          appId={appId}
        />
      ),
    },
    {
      id: 'operationObject',
      width: 180,
      name: _l('操作对象'),
      render: (_: unknown, data: LogRow) => {
        const fallback = data.log?.['operationObjectName'] || data.log?.['fullname'];
        const account = data.operationObject?.accountId
          ? data.operationObject
          : {
              accountId: data.log?.['operationObjectIsMultiple'] === '1' ? undefined : data.log?.['accountId'],
              avatar: data.log?.['avatar'],
            };
        return (
          <AccountCell
            account={account}
            fallback={fallback || data.operationObject?.fullname}
            appId={appId}
            projectId={data.projectId}
          />
        );
      },
    },
    fromLog('operationType', _l('操作类型'), 140),
    {
      ...fromLog('operationContent', _l('操作内容'), 360),
      render: (_: unknown, data: LogRow) => (
        <span className="breakAll" title={data.log?.['operationContent']}>
          {data.log?.['operationContent']}
        </span>
      ),
    },
    date,
  ];
}
