import { useEffect, useState } from 'react';
import { Popup } from 'antd-mobile';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getRequest } from 'src/utils/common';
import Date from './Date';
import OperationType from './OperationType';
import SelectAllAppProcess from './SelectAllAppProcess';
import SelectAppProcess from './SelectAppProcess';
import SelectProject from './SelectProject';
import Status from './Status';
import Users from './Users';

const Wrap = styled.div`
  background-color: var(--color-background-card);
  .header {
    padding: 10px calc(15px + env(safe-area-inset-right, 0px)) 10px 15px;
    justify-content: flex-end;
  }
  .body {
    padding: 0 calc(15px + env(safe-area-inset-right, 0px)) 0 15px;
    overflow: auto;
  }
  .close {
    font-weight: bold;
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-radius: var(--radius-circle);
    background-color: var(--color-border-secondary);
  }
  .footer {
    border-top: 1px solid var(--color-border-secondary);
    z-index: 0;
    background-color: var(--color-background-primary);
    padding-bottom: env(safe-area-inset-bottom, 0px);
    padding-right: env(safe-area-inset-right, 0px);
    .flex {
      padding: 10px;
    }
    .reset {
      background-color: var(--color-background-card);
    }
    .query {
      color: var(--color-white);
      background-color: var(--color-primary-solid);
    }
  }
`;

const width = document.documentElement.clientWidth - 60;

export default (props: any) => {
  const { tab, visible, query, todoListFilterParam, onClose, onQuery } = props;
  const [queryParam, onChangeQueryParam] = useState<{ date?: any; createAccount?: any; companyId?: any; apkId?: any; processId?: any; operationType?: any; status?: any }>({});
  const currentProjectId = localStorage.getItem('currentProjectId');
  const projectId = currentProjectId === 'external' ? '' : currentProjectId;
  const isProcessed = ['completeDispose', 'completeMySponsor', 'already'].includes(tab);
  const requestAppId = (getRequest() as { appId?: string }).appId;

  useEffect(() => {
    if (_.isEmpty(query)) {
      onChangeQueryParam({});
    }
  }, [query]);

  const renderDate = () => {
    return <Date date={queryParam.date} onChange={data => onChangeQueryParam({ ...queryParam, date: data })} />;
  };

  const renderAccount = () => {
    return (
      <Users
        projectId={projectId}
        createAccount={queryParam.createAccount}
        onChange={data => onChangeQueryParam({ ...queryParam, createAccount: data })}
      />
    );
  };

  const renderSelectProject = () => {
    return (
      <SelectProject
        companyId={queryParam.companyId}
        onChange={data => onChangeQueryParam({ ...queryParam, ...data })}
      />
    );
  };

  const renderSelectAppProcess = () => {
    return (
      <SelectAppProcess
        visible={visible}
        todoListFilterParam={todoListFilterParam}
        requestAppId={requestAppId}
        apkId={queryParam.apkId}
        processId={queryParam.processId}
        onChange={(data: any) => onChangeQueryParam({ ...queryParam, ...data })}
      />
    );
  };

  const renderSelectAllAppProcess = () => {
    return (
      <SelectAllAppProcess
        visible={visible}
        requestAppId={requestAppId}
        apkId={queryParam.apkId}
        processId={queryParam.processId}
        onChange={(data: any) => onChangeQueryParam({ ...queryParam, ...data })}
      />
    );
  };

  const renderOperationType = () => {
    return (
      <OperationType
        operationType={queryParam.operationType}
        onChange={data => onChangeQueryParam({ ...queryParam, operationType: data })}
      />
    );
  };

  const renderStatus = () => {
    return <Status status={queryParam.status} onChange={data => onChangeQueryParam({ ...queryParam, status: data })} />;
  };

  return (
    <Popup
      bodyStyle={{
        borderRadius: '14px 0 0 14px',
        overflow: 'hidden',
      }}
      position="right"
      visible={visible}
      onMaskClick={onClose}
      onClose={onClose}
    >
      <Wrap className="flexColumn h100" style={{ width }}>
        <div className="header flexRow valignWrapper">
          <Icon className="textTertiary close" icon="close" onClick={onClose} />
        </div>
        <div className="body flex">
          {['completeDispose', 'completeMySponsor'].includes(tab) && renderSelectProject()}
          {!['mySponsor', 'completeMySponsor'].includes(tab) && renderAccount()}
          {!isProcessed && renderSelectProject()}
          {!isProcessed && renderSelectAppProcess()}
          {isProcessed && renderDate()}
          {['completeDispose'].includes(tab) && renderOperationType()}
          {['completeMySponsor'].includes(tab) && renderStatus()}
          {isProcessed && renderSelectAllAppProcess()}
        </div>
        <div className="footer flexRow valignWrapper">
          <div
            className="flex Font16 centerAlign reset"
            onClick={() => {
              onQuery({});
              onClose();
            }}
          >
            {_l('重置')}
          </div>
          <div
            className="flex Font16 centerAlign query"
            onClick={() => {
              onQuery(queryParam);
              onClose();
            }}
          >
            {_l('查询')}
          </div>
        </div>
      </Wrap>
    </Popup>
  );
};
