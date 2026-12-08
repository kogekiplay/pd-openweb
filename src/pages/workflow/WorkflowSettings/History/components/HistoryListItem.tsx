import { useLayoutEffect, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import instanceVersion from '../../../api/instanceVersion';
import process from '../../../api/process';
import { pathCompletion } from 'src/utils/common';
import { FLOW_FAIL_REASON, FLOW_STATUS, STATUS2COLOR } from '../config';
import HistoryStatus from './HistoryStatus';

type VersionStatus =
  | { status: 'idle' | 'loading' | 'failed' }
  | { status: 'loaded'; date: string; workflowId: string };

export default ({
  status,
  title,
  id,
  instanceLog = { cause: 40005, nodeName: '', causeMsg: '' },
  debugEvents = [],
  createDate,
  onClick,
  index,
  updateSource,
  batchIds,
  onUpdateBatchIds,
  isPlugin,
  instanceType,
  isChatbot,
}: { status: any; title: any; id: any; instanceLog?: any; debugEvents?: any; createDate: any; onClick: any; index: any; updateSource: any; batchIds: any; onUpdateBatchIds: any; isPlugin: any; instanceType: any; isChatbot: any }) => {
  const isDelete = instanceType === -1;
  const { cause, nodeName, causeMsg } = instanceLog;
  const { color } = STATUS2COLOR[FLOW_STATUS[isDelete ? -1 : status]!.status]!;
  const displayedDate = moment(createDate);
  const [isRetry, setRetry] = useState(false);
  const [version, setVersion] = useState<VersionStatus>({ status: 'idle' });
  const versionRequest = useRef<object | null>(null);
  const showRetry = _.includes([3, 4], status) && !_.includes([6666, 7777], cause);
  const showSuspend = status === 1;
  const isDraftTest = _.includes(debugEvents, -1);

  useLayoutEffect(() => {
    setVersion({ status: 'idle' });
    return () => {
      versionRequest.current = null;
    };
  }, [id, isDraftTest]);

  const loadVersion = () => {
    if (versionRequest.current || isDraftTest) return;

    const request = {};
    versionRequest.current = request;
    setVersion({ status: 'loading' });
    process.getProcessPublish({ instanceId: id }).then(
      res => {
        if (versionRequest.current !== request) return;
        setVersion({ status: 'loaded', date: moment(res.lastPublishDate).format('YYYY-MM-DD HH:mm'), workflowId: res.id });
      },
      () => {
        if (versionRequest.current !== request) return;
        versionRequest.current = null;
        setVersion({ status: 'failed' });
      },
    );
  };

  return (
    <li className="historyListItem" onClick={() => !isDelete && onClick(id)}>
      {isRetry && <div className="workflowRetryLoading" />}
      <div className="batch">
        {status === 2 || cause === 7777 || isDelete ? null : (
          <Checkbox
            checked={!!batchIds.find((o: any) => o.id === id)}
            onClick={(checked: boolean, _value, e) => {
              e.stopPropagation();
              onUpdateBatchIds(
                !checked ? batchIds.concat({ id, status, cause, instanceType }) : batchIds.filter((o: any) => o.id !== id),
              );
            }}
          />
        )}
      </div>
      <div className="triggerData flex overflow_ellipsis Font14">{title || (isChatbot ? _l('发送文件') : '')}</div>
      <div className={cx('status', status)}>
        <div className="iconWrap">
          <HistoryStatus isList statusCode={isDelete ? -1 : status} />
        </div>
      </div>
      <div
        className="cause flex overflow_ellipsis"
        style={{ color }}
        title={
          cause
            ? cause === 40007
              ? FLOW_FAIL_REASON[cause]
              : !nodeName
                ? FLOW_FAIL_REASON[cause] || causeMsg
                : `${_l('节点:')} ${nodeName}, ${
                    cause === 7777 ? _l('过期自动中止') : FLOW_FAIL_REASON[cause] || causeMsg
                  }`
            : ''
        }
      >
        {cause
          ? cause === 40007
            ? FLOW_FAIL_REASON[cause]
            : !nodeName
              ? FLOW_FAIL_REASON[cause] || causeMsg
              : `${_l('节点:')} ${nodeName}, ${
                  cause === 7777 ? _l('过期自动中止') : FLOW_FAIL_REASON[cause] || causeMsg
                }`
          : ''}

        {isDelete && _l('已删除')}
      </div>
      <div className="triggerTime textSecondary">
        {displayedDate.isValid() ? displayedDate.format('YYYY-MM-DD HH:mm:ss') : ''}
      </div>

      <div className="retry">
        {(isDelete || showRetry || showSuspend) && (
          <Tooltip title={isDelete ? _l('恢复') : showRetry ? _l('重试') : _l('中止')}>
            <span
              onClick={e => {
                e.stopPropagation();
                if (isRetry) return;

                setRetry(true);

                (isDelete || showRetry ? instanceVersion.resetInstance : instanceVersion.endInstance)({
                  instanceId: id,
                })
                  .then(res => {
                    onUpdateBatchIds(
                      batchIds.map((o: any) => {
                        if (o.id === id) {
                          o.status = res.status;
                          o.cause = res.instanceLog.cause;
                        }

                        return o;
                      }),
                    );
                    updateSource(Object.assign(res, { id }), index);
                    setRetry(false);
                  })
                  .catch(() => {
                    setRetry(false);
                  });
              }}
            >
              <Icon
                className="Font16 pointer hoverColorPrimary Block textSecondary"
                icon={isDelete || showRetry ? 'rotate' : 'delete'}
              />
            </span>
          </Tooltip>
        )}
      </div>
      <div className="version">
        <Tooltip
          placement="bottomLeft"
          title={
            isDraftTest
              ? _l('编辑版测试')
              : version.status === 'loaded'
                ? _l('版本：%0', version.date)
                : version.status === 'failed'
                  ? _l('加载失败，请重试')
                  : _l('加载中')
          }
        >
          <span
            onMouseOver={loadVersion}
            onClick={e => {
              e.stopPropagation();

              if (version.status !== 'loaded' || !version.workflowId) return;

              window.open(pathCompletion(`${isPlugin ? '/workflowplugin' : '/workflowedit'}/${version.workflowId}`));
            }}
          >
            <Icon className="Font16 hoverColorPrimary Block textSecondary" icon="info_outline" />
          </span>
        </Tooltip>
      </div>
    </li>
  );
};
