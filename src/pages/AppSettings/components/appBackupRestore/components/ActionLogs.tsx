import { Fragment, useRef } from 'react';
import type { MouseEvent, ComponentProps } from 'react';
import { useEffect } from 'react';
import { useSetState } from 'react-use';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Icon, ScrollView } from 'ming-ui';
import { quickSelectUser } from 'ming-ui/functions';
import appManagementAjax from 'src/api/appManagement';
import DatePickSelect from 'src/pages/worksheet/components/DatePickerSelect';
import EmptyStatus from '../../EmptyStatus';

const Header = styled.div`
  display: flex;
  align-items: center;
  height: 50px;
  padding: 0 var(--space-6);
`;

const Content = styled.div`
  flex: 1;
  height: calc(100% - 50px);
  background-color: var(--color-background-secondary);
  padding: var(--space-4) 0;
  overflow: hidden;
`;

const SelectCon = styled.div`
  font-size: var(--font-sm);
  color: var(--color-text-tertiary);
  display: flex;
  justify-content: space-between;
  margin-bottom: var(--space-4);
  padding: 0 var(--space-6);
  .icon {
    font-size: var(--font-xl);
    color: var(--color-text-secondary);
  }
  .icon.icon-arrow-down {
    color: var(--color-text-tertiary);
    font-size: 8px;
    width: 18px;
    display: inline-block;
    text-align: center;
  }
  .icon-cancel {
    display: none;
  }
  .selectUser,
  .selectDate {
    padding: var(--space-2) var(--space-3);
    background: var(--color-background-primary);
    display: flex;
    align-items: center;
    width: fit-content;
    cursor: pointer;
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-sm);
    &:hover {
      box-shadow: var(--shadow-sm);
      .icon-cancel {
        display: inline-block;
      }
      .icon-arrow-down {
        display: none;
      }
    }
  }
  .selectUser {
    margin-right: var(--space-2);
  }
  .selectConText {
    margin: 0 var(--space-1);
  }
  .selectLight {
    color: var(--color-primary-text);
    .icon {
      color: var(--color-primary);
    }
  }
  .left {
    display: flex;
  }
`;

const ActionLogWrap = styled.div`
  border-bottom: 1px solid var(--color-border-secondary);
  padding: var(--space-4);
  background-color: var(--color-background-primary);
  margin: 0 var(--space-6) var(--space-4);
  box-shadow: var(--shadow-sm);
  .row {
    justify-content: space-between;
    font-size: var(--font-sm);
    .avatar {
      width: 20px;
      height: 20px;
      display: inline-block;
      border-radius: 50%;
      vertical-align: middle;
    }
    .name,
    .action,
    .date {
      color: var(--color-text-tertiary);
    }
  }
  .actContent {
    color: var(--color-text-title);
    padding-left: var(--space-2);
    .changeBefore {
      color: var(--color-text-disabled);
      text-decoration: line-through;
    }
  }
`;

const OPERATION_DATA_LIST: Record<number, string> = {
  6: _l('用备份还原了新应用'),
  1: _l('将应用备份为'),
  2: _l('将应用还原为'),
  3: _l('删除了备份'),
  4: _l('重命名了备份'),
  5: _l('下载了备份'),
  7: _l('从文件还原了数据'),
  8: _l('从文件还原了应用'),
};

const PAGESIZE = 10;

interface LogOperator {
  accountId: string;
  fullname?: string | undefined;
}
interface BackupLog {
  id?: string | undefined;
  operator?: { avatar?: string | undefined; fullname?: string | undefined } | undefined;
  operationType?: number | undefined;
  backupFileName?: string | undefined;
  oldBackupFileName?: string | undefined;
  operationDateTime?: string | undefined;
  rowTotal?: number | undefined;
  appItemTotal?: number | undefined;
}
type DateSelection = Parameters<NonNullable<ComponentProps<typeof DatePickSelect>['onChange']>>[0];
type LogTime = string | moment.Moment | Date | undefined;
interface LogQuery {
  pageIndex?: number | undefined;
  accountId?: string | undefined;
  startTime?: LogTime;
  endTime?: LogTime;
}
interface LogState extends LogQuery {
  selectUser?: LogOperator[] | undefined;
  selectDate: { visible: boolean; range?: DateSelection | undefined };
  pageIndexs: { newLogIndex: number; oldLogIndex: number };
  total?: number | undefined;
  pageIndex: number;
  isLoading: boolean;
  actLogList: BackupLog[];
}
interface LogProps {
  appId?: string | undefined;
  projectId?: string | undefined;
  onClose?: (() => void) | undefined;
}
export default function ActionLogs(props: LogProps) {
  const { appId, projectId, onClose = () => {} } = props;
  const selectUserRef = useRef<HTMLSpanElement>(null);
  const [{ selectUser, selectDate, isLoading, pageIndex, actLogList, startTime, endTime, total }, setPara] =
    useSetState<LogState>({
      selectUser: undefined,
      selectDate: {
        visible: false,
        range: undefined,
      },
      pageIndexs: {
        newLogIndex: 1,
        oldLogIndex: 0,
      },
      isLoading: false,
      pageIndex: 1,
      actLogList: [],
    });

  useEffect(() => {
    getList();
  }, []);

  const getList = ({ pageIndex = 1, ...rest }: LogQuery = {}) => {
    if (isLoading) return;
    setPara({ isLoading: true });
    appManagementAjax
      .pageGetBackupRestoreOperationLog({
        pageIndex: pageIndex || 1,
        pageSize: PAGESIZE,
        projectId,
        appId,
        isBackup: false,
        startTime,
        endTime,
        accountId: selectUser && !_.isEmpty(selectUser) && selectUser[0]!.accountId,
        ...rest,
      })
      .then(({ list = [], total }) => {
        let temp = pageIndex === 1 ? list : actLogList.concat(list);
        setPara({
          isLoading: false,
          actLogList: temp,
          pageIndex,
          total,
        });
      });
  };

  const selectUserCallback = (value: LogOperator[]) => {
    setPara({
      selectUser: value,
      pageIndex: 1,
    });
    getList({ accountId: value[0]!.accountId });
  };

  const pickUser = () => {
    const filterIds = ['user-sub', 'user-undefined'];
    quickSelectUser(selectUserRef.current!, {
      hidePortalCurrentUser: true,
      selectRangeOptions: false,
      includeSystemField: true,
      prefixOnlySystemField: true,
      prefixAccountIds: ['user-system'],
      rect: selectUserRef.current!.getBoundingClientRect(),
      tabType: 3,
      appId: appId,
      showMoreInvite: false,
      isTask: false,
      filterAccountIds: filterIds,
      selectedAccountIds: (selectUser || []).map(item => item.accountId),
      offset: {
        top: 2,
      },
      zIndex: 10001,
      SelectUserSettings: {
        unique: true,
        projectId: projectId,
        filterAccountIds: filterIds,
        selectedAccountIds: (selectUser || []).map(item => item.accountId),
        callback: selectUserCallback,
      },
      selectCb: selectUserCallback,
    });
  };

  const clearSelectUser = (e: MouseEvent) => {
    e.stopPropagation();
    setPara({
      selectUser: undefined,
      pageIndex: 1,
    });
    getList({ accountId: undefined, pageIndex: 1 });
  };

  const onScrollEnd = () => {
    if (!isLoading && actLogList.length < total!) {
      getList({ pageIndex: pageIndex + 1 });
    }
  };

  const clearSelectDate = (e: MouseEvent) => {
    e.stopPropagation();
    setPara({
      selectDate: {
        visible: selectDate.visible,
        range: undefined,
      },
      pageIndex: 1,
      startTime: undefined,
      endTime: undefined,
    });
    getList({ pageIndex: 1, startTime: undefined, endTime: undefined });
  };

  return (
    <Fragment>
      <Header>
        <div className="Font17 bold flex">{_l('操作日志')}</div>
        <Icon icon="close" className="Hand Font18" onClick={onClose} />
      </Header>
      <Content>
        <ScrollView className="h100" onScrollEnd={onScrollEnd}>
          <SelectCon>
            <div className="left">
              <span className={cx({ selectLight: selectUser }, 'selectUser')} onClick={pickUser} ref={selectUserRef}>
                <Icon icon="person" />
                <span className="selectConText">{selectUser ? selectUser[0]!.fullname : _l('操作者')}</span>
                <Icon icon="arrow-down" style={selectUser ? {} : { display: 'inline-block' }} />
                {selectUser && <Icon onClick={clearSelectUser} icon="cancel" />}
              </span>
            </div>
            <Trigger
              popupVisible={selectDate.visible}
              onPopupVisibleChange={visible =>
                setPara({
                  selectDate: {
                    ...selectDate,
                    visible: visible,
                  },
                })
              }
              action={['click']}
              popupAlign={{ points: ['tr', 'br'] }}
              popup={
                <DatePickSelect
                  onChange={data => {
                    setPara({
                      selectDate: {
                        visible: false,
                        range: !data.value
                          ? undefined
                          : {
                              ...data,
                              value: [data.value[0], data.value[1]],
                            },
                      },
                      startTime: !data.value ? undefined : data.value[0],
                      endTime: !data.value ? undefined : data.value[1],
                      pageIndex: 1,
                    });
                    getList({
                      startTime: !data.value ? undefined : moment(data.value[0]).format('YYYY-MM-DD HH:mm:ss'),
                      endTime: !data.value ? undefined : moment(data.value[1]).format('YYYY-MM-DD HH:mm:ss'),
                      pageIndex: 1,
                    });
                  }}
                />
              }
            >
              <span className={`${selectDate.range ? 'selectLight' : ''} selectDate`}>
                <Icon icon="event" />
                {selectDate.range && <span className="selectConText">{selectDate.range.label}</span>}
                {selectDate.range && <Icon icon="arrow-down" />}
                {selectDate.range && <Icon icon="cancel" onClick={clearSelectDate} />}
              </span>
            </Trigger>
          </SelectCon>

          {_.isEmpty(actLogList) ? (
            <EmptyStatus
              icon="assignment"
              radiusSize={100}
              iconClassName="Font36"
              emptyTxt={_l('暂无日志信息')}
              emptyTxtClassName="Font15 mTop12"
            />
          ) : (
            actLogList.map(item => {
              const {
                id,
                operator = {},
                operationType,
                backupFileName,
                oldBackupFileName,
                operationDateTime,
                rowTotal,
                appItemTotal,
              } = item;
              return (
                <ActionLogWrap key={id}>
                  <div className="flexRow row mBottom10">
                    <img src={operator.avatar} className="avatar mRight8" />
                    <span className="Font12 mRight5">{operator.fullname}</span>
                    <span className="action flex">
                      {(operationType || operationType === 0) && OPERATION_DATA_LIST[item.operationType as keyof typeof OPERATION_DATA_LIST]}
                    </span>
                    <div className="date">{moment(operationDateTime).format('YYYY-MM-DD HH:mm:ss')}</div>
                  </div>
                  <div className="actContent">
                    <span className={cx('mRight6', { changeBefore: operationType === 4 })}>
                      {operationType === 4 ? oldBackupFileName : backupFileName}
                    </span>
                    {operationType === 4 && <span className="renameContent">{backupFileName}</span>}
                  </div>
                  {appItemTotal || rowTotal ? (
                    <div className="textTertiary">
                      <span className="mRight16"> {appItemTotal ? _l('%0个应用项', appItemTotal) : ''}</span>
                      <span>{rowTotal ? _l('%0行记录', rowTotal) : ''}</span>
                    </div>
                  ) : (
                    ''
                  )}
                </ActionLogWrap>
              );
            })
          )}
        </ScrollView>
      </Content>
    </Fragment>
  );
}
