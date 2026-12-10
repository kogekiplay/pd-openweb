import { useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import { Drawer } from 'antd';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import moment from 'moment';
import styled from 'styled-components';
import filterXSS from 'xss';
import { Icon, LoadDiv, ScrollView, UserHead } from 'ming-ui';
import { quickSelectUser } from 'ming-ui/functions';
import variableApi from 'src/api/variable';
import DatePickSelect from 'worksheet/components/DatePickerSelect';
import { completeAdminLogLinks } from 'src/pages/Admin/logs/utils';

const LogDrawer = styled(Drawer)`
  color: var(--color-text-title);
  .ant-drawer-mask {
    background-color: transparent;
  }
  .ant-drawer-content-wrapper {
    box-shadow: var(--shadow-lg);
  }
  .ant-drawer-header {
    border-bottom: 0;
    .ant-drawer-header-title {
      flex-direction: row-reverse;
      .ant-drawer-title {
        font-size: 17px;
        font-weight: 600;
      }
      .ant-drawer-close {
        padding: 0;
        margin-top: -24px;
        margin-right: -12px;
      }
    }
  }
  .ant-drawer-body {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 0;

    .filterWrapper {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 25px;

      .icon {
        font-size: var(--font-lg);
        color: var(--color-text-secondary);
      }
      .icon.icon-arrow-down {
        color: var(--color-text-tertiary);
        font-size: 8px;
        width: 16px;
        display: inline-block;
        text-align: center;
      }
      .icon-cancel {
        display: none;
      }

      .selectUser,
      .selectDate {
        padding: 10px;
        background: var(--color-background-primary);
        display: flex;
        align-items: center;
        width: fit-content;
        cursor: pointer;
        border-radius: var(--radius-sm);
        box-shadow: var(--shadow-sm);
        border: 1px solid var(--color-background-secondary);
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
      .selectConText {
        margin: 0 var(--space-1);
        color: var(--color-text-tertiary);
      }
      .selectLight {
        color: var(--color-primary-text);
        .icon {
          color: var(--color-primary);
        }
        .selectConText {
          color: var(--color-primary-text);
        }
      }
    }
    .emptyText {
      margin-top: 100px;
      font-size: var(--font-sm);
      color: var(--color-text-disabled);
      text-align: center;
    }
  }
`;

const LogItem = styled.div`
  display: flex;
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  margin: 0 10px;
  border-bottom: 1px solid var(--color-border-secondary);

  .logContent {
    font-size: var(--font-xs);
    color: var(--color-text-tertiary);
    a {
      color: var(--color-text-title);
    }
  }
  .operatorAvatar {
    display: inline-block !important;
    margin-right: var(--space-2);
    img {
      margin-top: -2px;
    }
  }
`;

export interface VarLogProps {
  onClose: () => void;
  variableId: string;
  projectId?: string | undefined;
}

type LogUser = { accountId: string; fullname: string; avatar?: string };
type VarLogEntry = { id: string; operator: LogUser; opeartContent: string; operationDatetime: string };
type LogDateRange = { label?: string | undefined; value: [string | undefined, string | undefined] };

export default function VarLog(props: VarLogProps) {
  const { onClose, variableId, projectId = '' } = props;
  const selectUserRef = useRef<HTMLSpanElement>(null);
  const [{ selectUser, selectDate }, setFilter] = useSetState({
    selectUser: undefined as LogUser[] | undefined,
    selectDate: {
      visible: false,
      range: undefined as LogDateRange | undefined,
    },
  });
  const [fetchState, setFetchState] = useSetState<{ loading: boolean; pageIndex: number; noMore: boolean; operator?: LogUser[] }>({ loading: true, pageIndex: 1, noMore: false });
  const [logList, setLogList] = useState<VarLogEntry[]>([]);

  const onFetch = () => {
    const operator = ((selectUser || [])[0] || {} as Partial<LogUser>).accountId;
    const startDateTime = (((selectDate.range || {} as Partial<LogDateRange>).value || {}) as Partial<LogDateRange["value"]>)[0];
    const endDateTime = (((selectDate.range || {} as Partial<LogDateRange>).value || {}) as Partial<LogDateRange["value"]>)[1];
    const start = startDateTime ? moment(startDateTime).format('YYYY-MM-DD HH:mm:ss') : undefined;
    const end = endDateTime ? moment(endDateTime).format('YYYY-MM-DD HH:mm:ss') : undefined;

    setFetchState({ loading: true });
    variableApi
      .getLogs({
        variableId,
        pageIndex: fetchState.pageIndex,
        pageSize: 50,
        start,
        end,
        operator,
      })
      .then(({ logs }) => {
        setLogList(fetchState.pageIndex > 1 ? logList.concat(logs) : logs);
        setFetchState({ loading: false, noMore: logs.length < 50 });
      });
  };

  useEffect(onFetch, [fetchState.pageIndex, selectUser, selectDate]);

  const onScrollEnd = () => {
    if (!fetchState.noMore) {
      setFetchState({ pageIndex: fetchState.pageIndex + 1 });
    }
  };

  const selectUserCallback = (value: ApiPayload) => {
    setFetchState({ operator: value });
    setFilter({ selectUser: value });
  };

  const pickUser = () => {
    const filterIds = ['user-sub', 'user-undefined'];
    quickSelectUser(selectUserRef.current, {
      fromAdmin: true,
      hidePortalCurrentUser: true,
      selectRangeOptions: false,
      includeSystemField: true,
      prefixOnlySystemField: true,
      rect: selectUserRef.current!.getBoundingClientRect(),
      tabType: 1,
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
        projectId,
        filterAccountIds: filterIds,
        filterResigned: false,
        selectedAccountIds: (selectUser || []).map(item => item.accountId),
        callback: selectUserCallback,
      },
      selectCb: selectUserCallback,
    });
  };

  return (
    <LogDrawer
      open
      size={470}
      placement="right"
      title={_l('日志')}
      closeIcon={<Icon icon="close" className="Font18" />}
      onClose={onClose}
    >
      <div className="filterWrapper">
        <span className={cx({ selectLight: selectUser }, 'selectUser')} onClick={pickUser} ref={selectUserRef}>
          <Icon icon="task_custom_personnel" />
          <span className="selectConText">{selectUser ? selectUser[0]!.fullname : _l('操作者')}</span>
          <Icon icon="arrow-down" style={selectUser ? {} : { display: 'inline-block' }} />
          {selectUser && (
            <Icon
              onClick={e => {
                e.stopPropagation();
                setFilter({ selectUser: undefined });
              }}
              icon="cancel"
            />
          )}
        </span>
        <Trigger
          popupVisible={selectDate.visible}
          onPopupVisibleChange={visible =>
            setFilter({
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
              onChange={(data: { label?: string; value?: string[] }) => {
                if (!data.value) {
                  return;
                }

                setFilter({
                  selectDate: {
                    visible: false,
                    range: {
                      ...data,
                      value: [data.value[0], data.value[1]],
                    },
                  },
                });
              }}
            />
          }
        >
          <span className={`${selectDate.range ? 'selectLight' : ''} selectDate`}>
            <Icon icon="event" />
            {selectDate.range && <span className="selectConText">{selectDate.range.label}</span>}
            {selectDate.range && <Icon icon="arrow-down" />}
            {selectDate.range && (
              <Icon
                icon="cancel"
                onClick={e => {
                  e.stopPropagation();
                  setFilter({
                    selectDate: {
                      visible: selectDate.visible,
                      range: undefined as LogDateRange | undefined,
                    },
                  });
                }}
              />
            )}
          </span>
        </Trigger>
      </div>
      {fetchState.loading && fetchState.pageIndex === 1 ? (
        <LoadDiv className="mTop10" />
      ) : !logList.length ? (
        <div className="emptyText">{_l('暂无数据')}</div>
      ) : (
        <ScrollView onScrollEnd={onScrollEnd}>
          {logList.map(item => {
            return (
              <LogItem key={item.id}>
                <div>
                  <UserHead
                    className="circle operatorAvatar"
                    user={{
                      userHead: item.operator.avatar,
                      accountId: item.operator.accountId,
                    }}
                    size={20}
                    projectId={projectId}
                  />
                  <span className="Font12 mRight8">{item.operator.fullname}</span>
                  <span
                    className="logContent"
                    dangerouslySetInnerHTML={{
                      __html: filterXSS(completeAdminLogLinks(item.opeartContent)),
                    }}
                  ></span>
                </div>
                <div className="Font12 textTertiary nowrap pTop2">{item.operationDatetime}</div>
              </LogItem>
            );
          })}
        </ScrollView>
      )}
    </LogDrawer>
  );
}
