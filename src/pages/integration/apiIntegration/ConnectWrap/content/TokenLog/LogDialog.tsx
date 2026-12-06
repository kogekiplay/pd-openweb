import React, { useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import JsonView from '@mingdaocom/json-view';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import { isChartDarkMode, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import { METHODS_TYPE } from 'src/pages/workflow/WorkflowSettings/enum.js';

const TABLIST = ['请求参数', '返回值'];

const Wrap = styled.div`
  .tabCon {
    border-bottom: 1px solid var(--color-border-secondary);
    li {
      font-size: 15px;
      font-weight: 600;
      color: var(--color-text-title);
      display: inline-block;
      margin: 0 18px;
      padding: 0 var(--space-5) 10px;
      box-sizing: border-box;
      border-bottom: 3px solid transparent;
      &.isCur {
        color: var(--color-primary-text);
        border-bottom: 3px solid var(--color-primary);
      }
    }
  }
  .con {
    height: 380px;
    background: var(--color-cyan-blue);
    overflow: auto;
    padding: var(--space-4);
  }
`;

type RequestLog = { method: number; url: string; contentType: number; requests?: object | undefined; body?: string | undefined; json?: { result?: string } };
type LogDialogProps = {
  title?: string | undefined;
  onCancel: () => void;
  logInfo?: { requestCatch?: RequestLog | undefined; msg?: object | undefined; createdDate?: string; completeDate?: string; completeType?: number } | null | undefined;
};

export default function LogDialog(props: LogDialogProps) {
  const { logInfo = {} } = props as Omit<LogDialogProps, 'logInfo'> & { logInfo?: NonNullable<LogDialogProps['logInfo']> };
  const [isDark, setIsDark] = useState(() => isChartDarkMode());
  const [{ data, tab }, setState] = useSetState({
    data: logInfo.requestCatch,
    tab: 0,
  });

  useEffect(() => subscribeChartThemeChange(() => setIsDark(isChartDarkMode())), []);

  const jsonViewTheme = isDark ? 'twilight' : 'rjv-default';

  const renderTabCon = () => {
    return (
      <div className="tabCon TxtLeft mTop22">
        <ul>
          {TABLIST.map((o, i) => {
            return (
              <li
                key={i}
                className={cx('Hand Font15', { isCur: tab === i })}
                onClick={() => {
                  setState({ tab: i });
                }}
              >
                {o}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const getInfo = (info: string | undefined) => {
    let da = {};

    if (!info) {
      return da;
    }

    try {
      da = JSON.parse(info);
    } catch (error) {
      console.log(error);
      da = {
        data: info,
      };
    }

    return da;
  };

  return (
    <Dialog
      className=""
      width="740"
      visible={true}
      title={props.title ? props.title : _l('查看 API 请求日志详情')}
      footer={null}
      onCancel={props.onCancel}
    >
      <Wrap className="">
        {!logInfo.requestCatch ? (
          <div className="con mTop16">
            <JsonView theme={jsonViewTheme} data={logInfo.msg || {}} />
          </div>
        ) : (
          <React.Fragment>
            {renderTabCon()}
            <p className="textTertiary mTop24 WordBreak">
              {tab === 0 ? (
                <React.Fragment>
                  {`(${(METHODS_TYPE.find(o => o.value === data!.method) || {}).text})`} {data!.url}
                </React.Fragment>
              ) : (
                <React.Fragment>
                  {!_.get(data, 'json.code')
                    ? _l(
                        '请求时间 %0, 耗时 %1 秒',
                        _.get(props, 'logInfo.createdDate'),
                        !_.get(props, 'logInfo.completeDate')
                          ? ''
                          : moment(_.get(props, 'logInfo.completeDate')).diff(
                              moment(_.get(props, 'logInfo.createdDate')),
                              'seconds',
                            ),
                      )
                    : _l(
                        '请求时间 %0, 状态码 %1，耗时 %2 秒',
                        _.get(props, 'logInfo.createdDate'),
                        _.get(data, 'json.code'),
                        !_.get(props, 'logInfo.completeDate')
                          ? ''
                          : moment(_.get(props, 'logInfo.completeDate')).diff(
                              moment(_.get(props, 'logInfo.createdDate')),
                              'seconds',
                            ),
                      )}
                  ，{_l('请求结果')}
                  <span className={cx('mLeft5', { textError: logInfo.completeType !== 1 })}>
                    {logInfo.completeType === 1 ? _l('完成') : _l('未完成')}
                  </span>
                </React.Fragment>
              )}
            </p>
            <div className="con mTop16">
              <JsonView
                theme={jsonViewTheme}
                data={
                  tab !== 0
                    ? getInfo(_.get(data, 'json.result'))
                    : [1, 4, 5].includes(data!.contentType)
                      ? data!.requests
                      : getInfo(data!.body)
                }
              />
            </div>
          </React.Fragment>
        )}
      </Wrap>
    </Dialog>
  );
}
