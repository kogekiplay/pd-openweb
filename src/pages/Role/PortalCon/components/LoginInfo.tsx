import { useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Icon, MdAntDateRangePicker } from 'ming-ui';
import autoSize from 'ming-ui/components/AutoSize';
import externalPortalAjax from 'src/api/externalPortal';
import PorTalTable from 'src/pages/Role/PortalCon/tabCon/portalComponent/PortalTable';
import { dateConvertToUserZone } from 'src/utils/platform/runtime/timeZone';
import { pageSize } from '../tabCon/util';
import {
  createActionLogParams,
  DEFAULT_LOG_FILTER,
  type LogFilter,
  type LogTab,
  normalizeLogRows,
} from './LoginInfo.util';
import { getLogColumns } from './LoginInfoColumns';

const AutoSizePorTalTable = autoSize(PorTalTable);

const Wrap = styled.div`
  .con {
    min-height: 400px;
    padding-bottom: var(--space-5);
    overflow: auto;
  }
  .topAct {
    padding-bottom: var(--space-4);
    .searchWrapper {
      width: 230px;
      height: 32px;
      background: var(--color-background-primary);
      border: 1px solid var(--color-border-secondary);
      border-radius: var(--radius-sm);
      vertical-align: middle;
      .cursorText {
        height: 30px;
        border: none;
      }

      display: flex;
      padding: 0 5px;
      input {
        flex: 1;
        width: 178px;
        border: none;
        line-height: 32px;
        box-sizing: border-box;
        vertical-align: top;
      }
      i::before {
        line-height: 32px;
      }
      .none {
        display: none;
      }
    }
    .ant-picker {
      width: 410px;
      .ant-picker-input {
        height: 32px;
        background: var(--color-background-primary);
        border: 1px solid var(--color-border-secondary);
        border-radius: var(--radius-sm);
        padding: 0 15px;
      }
    }
  }
`;

function LoginInfo({ appId }: { appId: string }) {
  const [tab, setTab] = useState<LogTab>('login');
  const [info, setState] = useSetState(DEFAULT_LOG_FILTER);
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<(HapApi.MD.Entity.ActionLog & { rowid: string })[]>([]);
  const [count, setCount] = useState(0);
  const requestRef = useRef<ApiResult | undefined>(undefined);
  const columns = getLogColumns(tab, appId);

  const getList = (patch: Partial<LogFilter> = {}) => {
    const filter = { ...info, ...patch };
    setState(patch);
    setLoading(true);
    requestRef.current?.abort();
    const request = externalPortalAjax.getUserActionLogs(createActionLogParams(appId, tab, filter, pageSize));
    requestRef.current = request;
    request
      .then(({ data }) => {
        if (requestRef.current !== request) return;
        setList(normalizeLogRows(data?.list || [], tab, filter.pageIndex, dateConvertToUserZone));
        setCount(data?.totalCount || 0);
      })
      .catch(() => {})
      .finally(() => {
        if (requestRef.current !== request) return;
        requestRef.current = undefined;
        setLoading(false);
      });
  };

  useEffect(() => {
    setList([]);
    setCount(0);
    getList(DEFAULT_LOG_FILTER);
    return () => {
      const request = requestRef.current;
      requestRef.current = undefined;
      request?.abort();
    };
  }, [appId, tab]);
  return (
    <Wrap>
      <div className="flexRow mBottom16" role="tablist">
        {(['login', 'manage'] as const).map(item => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={item === tab}
            className={`mRight20 ${item === tab ? 'bold colorPrimary' : 'textSecondary'}`}
            onClick={() => setTab(item)}
          >
            {item === 'login' ? _l('登录日志') : _l('管理日志')}
          </button>
        ))}
      </div>
      <div className="topAct">
        <span className="title InlineBlock textSecondary">{tab === 'login' ? _l('用户') : _l('操作对象')}</span>
        <div className="searchWrapper InlineBlock mLeft16">
          <Icon icon="search" className="Font18 textTertiary" />
          <input
            name="loginInfo"
            autoComplete="off"
            type="text"
            className="cursorText"
            placeholder={tab === 'login' ? _l('搜索用户名称、手机号、邮箱') : _l('搜索操作对象')}
            onChange={event => {
              setState({
                searchValue: _.trim(event.target.value),
              });
            }}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                getList({
                  searchValue: _.trim((event.target as HTMLInputElement).value),
                  pageIndex: 1,
                });
              }
            }}
            value={info.searchValue}
          />
          {info.searchValue && (
            <Icon
              icon="cancel"
              className="Font18 Hand textTertiary"
              onClick={() => {
                getList({
                  searchValue: '',
                  pageIndex: 1,
                });
              }}
            />
          )}
        </div>
        <span className="textSecondary mLeft50 InlineBlock">{tab === 'login' ? _l('登录时间') : _l('操作时间')}</span>
        <MdAntDateRangePicker
          value={info.startDate && info.endDate ? [moment(info.startDate), moment(info.endDate)] : []}
          showTime={{ format: 'HH:mm' }}
          format="YYYY-MM-DD HH:mm"
          onChange={(moments: [moment.Moment | null, moment.Moment | null] | null) => {
            getList({
              startDate: !moments || !moments[0] ? '' : moments[0].format('YYYY-MM-DD HH:mm'),
              endDate: !moments || !moments[1] ? '' : moments[1].format('YYYY-MM-DD HH:mm'),
              pageIndex: 1,
            });
          }}
        />
      </div>
      <div className="con">
        <AutoSizePorTalTable
          columns={columns}
          noShowCheck
          list={list}
          pageSize={pageSize}
          loading={loading}
          pageIndex={info.pageIndex}
          total={count}
          changePage={(pageIndex: number) => {
            getList({ pageIndex });
          }}
        />
      </div>
    </Wrap>
  );
}

export default LoginInfo;
