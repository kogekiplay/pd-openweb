import { useCallback, useEffect, useRef, useState } from 'react';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog, Icon, LoadDiv, Support } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import activityAJAX from '../../../api/activity';
import activityV2 from '../../../apiV2/activity';
import emptyListPng from '../images/emptyList.png';

const DialogWarp = styled(Dialog)`
  .header {
    padding: var(--space-6) 0;
  }
  li {
    &.list {
      height: 68px;
    }
  }
  .list {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--color-border-primary);
    .icon-delete {
      display: none;
    }
    &:hover {
      .icon-delete {
        display: block;
      }
    }
    .w40 {
      width: 40px;
    }
    .w150 {
      width: 150px;
    }
    .w190 {
      width: 190px;
    }
  }
  .emptyListWrap {
    padding: 100px 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    img {
      width: 130px;
      height: 130px;
      border-radius: 50%;
    }
    .text {
      margin-top: var(--space-6);
    }
  }
`;

type DialogProps = { processId: string; onClose: () => void };

const SerialQueue = ({ processId, onClose }: DialogProps) => {
  const [list, setList] = useState<Array<{ id: string; title: string; date: string; createDate?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [pageIndex, setPageIndex] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const getSerialList = (pageIndex = 1) => {
    setLoading(true);

    activityAJAX.getList({ processId, pageIndex, pageSize: 30 }).then(res => {
      setLoading(false);
      setList(pageIndex === 1 ? res : list.concat(res));
      setPageIndex(pageIndex);
      setHasMore(res.length > 0);
    });
  };

  const handleScroll = _.throttle(e => {
    if (e.target.scrollTop + e.target.clientHeight >= e.target.scrollHeight - 30 && !loading && hasMore) {
      getSerialList(pageIndex + 1);
    }
  });

  const removePendingProcess = (id = '') => {
    activityAJAX.remove({ processId, id }).then(() => {
      getSerialList();
    });
  };

  useEffect(() => {
    getSerialList();
  }, []);

  return (
    <DialogWarp
      visible
      width={960}
      overlayClosable={false}
      type="fixed"
      title={_l('串行等待中的流程')}
      onScroll={handleScroll}
      onCancel={onClose}
      footer={null}
    >
      <div className="textSecondary flexRow alignItemsCenter">
        {_l('工作流配置为“严格串行”时，运行中的工作流需要等待前序的流程执行完毕')}
        <Support
          type={3}
          text={_l('了解更多')}
          className="colorPrimary hoverColorPrimaryDark mLeft5"
          href="https://help.mingdao.com/workflow/configuration#operation-mode"
        />
        <div className="flex" />
        <div className="hoverColorPrimary pointer" onClick={() => removePendingProcess()}>
          {_l('取消等待中的流程')}
        </div>
        <div className="icon-refresh1 Font16 hoverColorPrimary pointer mLeft15" onClick={() => getSerialList()}></div>
      </div>

      <div className="list bold textSecondary Font14 mTop30 pBottom5">
        <div className="w150 mLeft16">{_l('状态')}</div>
        <div className="flex">{_l('流程触发数据')}</div>
        <div className="w190">{_l('加入排队时间')}</div>
        <div className="w150">{_l('触发时间')}</div>
        <div className="w40" />
      </div>

      {loading && pageIndex === 1 && <LoadDiv className="mTop15" />}

      {!loading && !list.length && (
        <div className="emptyListWrap">
          <img src={emptyListPng} />
          <div className="text textSecondary Font16">{_l('没有串行等待中的流程')}</div>
        </div>
      )}

      <ul>
        {list.map((item, index) => {
          return (
            <li className="list" key={index}>
              <div className="w150 mLeft16 bold flexRow alignItemsCenter">
                <Icon
                  icon="play-circle"
                  className="Font24 mRight6"
                  style={{ color: item.createDate ? 'var(--color-primary)' : 'var(--color-cyan-dark)' }}
                />
                {item.createDate ? _l('运行中') : _l('等待中')}
              </div>
              <div className="flex ellipsis mRight15">
                {_l('数据：')}
                {item.title}
              </div>
              <div className="w190">{moment(item.date).format('YYYY-MM-DD HH:mm:ss')}</div>
              <div className="w150">{item.createDate ? moment(item.createDate).format('YYYY-MM-DD HH:mm:ss') : ''}</div>
              <div className="w40">
                {index === 0 && (
                  <Tooltip title={_l('中止')}>
                    <span onClick={() => removePendingProcess(item.id)}>
                      <Icon icon="delete" className="Font16 pointer hoverColorPrimary textSecondary" />
                    </span>
                  </Tooltip>
                )}
              </div>
            </li>
          );
        })}

        {loading && pageIndex > 1 && <LoadDiv className="mTop10" />}
      </ul>
    </DialogWarp>
  );
};

type Partition = {
  sequenceId: string;
  firstQueuedDate?: string | number;
  partitionControls?: { controlName: string; value: string }[];
};
type QueueEntry = { id: string; title?: string; date?: string | number; createDate?: string | number };
const PAGE_SIZE = 30;
const formatTime = (value?: string | number) => (value ? moment(value).format('YYYY-MM-DD HH:mm:ss') : '');

function PartitionEntries({
  processId,
  sequenceId,
  revision,
}: {
  processId: string;
  sequenceId: string;
  revision: number;
}) {
  const [rows, setRows] = useState<QueueEntry[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const request = useRef<ApiResult | undefined>(undefined);
  const cancellation = useRef<ApiResult | undefined>(undefined);

  const load = useCallback(
    (pageIndex: number) => {
      if (request.current && pageIndex !== 1) return;
      request.current?.abort();
      const next = activityV2.getList_2({ processId, sequenceId, pageIndex, pageSize: PAGE_SIZE });
      request.current = next;
      setLoading(true);
      next
        .then(result => {
          if (request.current !== next) return;
          const entries: QueueEntry[] = Array.isArray(result) ? result : [];
          setRows(current => (pageIndex === 1 ? entries : [...current, ...entries]));
          setPage(pageIndex);
          setMore(entries.length >= PAGE_SIZE);
        })
        .catch(() => {})
        .finally(() => {
          if (request.current === next) {
            request.current = undefined;
            setLoading(false);
          }
        });
    },
    [processId, sequenceId],
  );

  useEffect(() => {
    load(1);
    return () => {
      const pending = request.current;
      request.current = undefined;
      pending?.abort();
    };
  }, [load, revision]);

  useEffect(() => {
    return () => {
      const cancel = cancellation.current;
      cancellation.current = undefined;
      cancel?.abort();
    };
  }, [processId, sequenceId]);

  const cancelEntry = (id: string) => {
    if (!id || cancellation.current) return;
    const pending = activityAJAX.remove({ processId, id });
    cancellation.current = pending;
    pending
      .then(() => {
        if (cancellation.current === pending) load(1);
      })
      .catch(() => {})
      .finally(() => {
        if (cancellation.current === pending) cancellation.current = undefined;
      });
  };

  return (
    <div className="mLeft30">
      <div className="list bold textSecondary Font12 pBottom5">
        <div className="w150 mLeft16">{_l('状态')}</div>
        <div className="flex">{_l('流程触发数据')}</div>
        <div className="w190">{_l('加入排队时间')}</div>
        <div className="w150">{_l('触发时间')}</div>
        <div className="w40" />
      </div>
      <ul>
        {rows.map((item, index) => (
          <li className="list" key={item.id}>
            <div className="w150 mLeft16 bold">{item.createDate ? _l('运行中') : _l('等待中')}</div>
            <div className="flex ellipsis mRight15">{item.title}</div>
            <div className="w190">{formatTime(item.date)}</div>
            <div className="w150">{formatTime(item.createDate)}</div>
            <div className="w40">
              {index === 0 && (
                <button type="button" title={_l('取消')} onClick={() => cancelEntry(item.id)}>
                  <Icon icon="delete" className="Font16 hoverColorPrimary" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {loading && <LoadDiv className="mTop10" />}
      {!loading && more && (
        <button type="button" className="colorPrimary mTop10" onClick={() => load(page + 1)}>
          {_l('加载更多')}
        </button>
      )}
    </div>
  );
}

function PartitionQueue({ processId, onClose }: DialogProps) {
  const [partitions, setPartitions] = useState<Partition[]>([]);
  const [expanded, setExpanded] = useState(new Map<string, number>());
  const [loading, setLoading] = useState(true);
  const request = useRef<ApiResult | undefined>(undefined);
  const cancellation = useRef<ApiResult | undefined>(undefined);

  const refresh = useCallback(() => {
    request.current?.abort();
    const next = activityV2.getPartitionList({ processId });
    request.current = next;
    setLoading(true);
    next
      .then(result => {
        if (request.current !== next) return;
        const list: Partition[] = Array.isArray(result) ? result : [];
        setPartitions(list);
        setExpanded(current => {
          const refreshed = new Map<string, number>();
          for (const { sequenceId } of list) {
            const revision = current.get(sequenceId);
            if (revision !== undefined) refreshed.set(sequenceId, revision + 1);
          }
          return refreshed;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (request.current === next) {
          request.current = undefined;
          setLoading(false);
        }
      });
  }, [processId]);

  useEffect(() => {
    refresh();
    return () => {
      const pending = request.current;
      request.current = undefined;
      pending?.abort();
      const cancel = cancellation.current;
      cancellation.current = undefined;
      cancel?.abort();
    };
  }, [refresh]);

  const cancelPartition = (sequenceId?: string) => {
    if (cancellation.current) return;
    const pending = activityV2.remove_1(sequenceId ? { processId, sequenceId } : { processId });
    cancellation.current = pending;
    pending
      .then(() => {
        if (cancellation.current !== pending) return;
        setExpanded(current => {
          const next = new Map(current);
          if (sequenceId) next.delete(sequenceId);
          else next.clear();
          return next;
        });
        refresh();
      })
      .catch(() => {})
      .finally(() => {
        if (cancellation.current === pending) cancellation.current = undefined;
      });
  };

  const toggle = (id: string, reload = false) => {
    setExpanded(current => {
      const next = new Map(current);
      const revision = current.get(id);
      if (reload || revision === undefined) next.set(id, (revision || 0) + 1);
      else next.delete(id);
      return next;
    });
  };
  const controlNames = [
    ...new Set(partitions.flatMap(item => (item.partitionControls || []).map(control => control.controlName))),
  ].join(' / ');

  return (
    <DialogWarp
      visible
      width={960}
      overlayClosable={false}
      type="fixed"
      title={_l('串行等待中的流程')}
      onCancel={onClose}
      footer={null}
    >
      <div className="textSecondary flexRow alignItemsCenter">
        {_l('工作流配置为“分区严格串行”时，运行中的工作流需要等待前序的流程执行完毕')}
        <Support type={3} text={_l('了解更多')} href="https://help.mingdao.com/workflow/configuration#operation-mode" />
        <div className="flex" />
        <button type="button" className="hoverColorPrimary" onClick={() => cancelPartition()}>
          {_l('取消等待中的流程')}
        </button>
        <button type="button" className="mLeft15 hoverColorPrimary" title={_l('刷新')} onClick={refresh}>
          <Icon icon="refresh1" className="Font16" />
        </button>
      </div>
      <div className="list bold textSecondary Font14 mTop20 pBottom5">
        <div className="flex">{controlNames ? _l('分区（%0）', controlNames) : _l('分区')}</div>
        <div className="w190">{_l('首次加入排队时间')}</div>
        <div className="w150">{_l('操作')}</div>
      </div>
      {loading && <LoadDiv className="mTop15" />}
      {!loading && !partitions.length && (
        <div className="emptyListWrap">
          <img src={emptyListPng} alt="" />
          <div className="text textSecondary Font16">{_l('没有串行等待中的流程')}</div>
        </div>
      )}
      {partitions.map(item => {
        const id = item.sequenceId;
        const revision = expanded.get(id);
        return (
          <div key={id}>
            <div className="list pTop12 pBottom12">
              <button
                type="button"
                className="flex TxtLeft bold ellipsis"
                aria-expanded={revision !== undefined}
                onClick={() => toggle(id)}
              >
                <Icon icon={revision === undefined ? 'arrow-right-tip' : 'arrow-down-tip'} className="mRight8" />
                {(item.partitionControls || []).map(control => control.value).join(' / ') || '—'}
              </button>
              <div className="w190">{formatTime(item.firstQueuedDate)}</div>
              <div className="w150">
                <button type="button" className="hoverColorPrimary" title={_l('刷新')} onClick={() => toggle(id, true)}>
                  <Icon icon="refresh1" className="Font16" />
                </button>
                <button
                  type="button"
                  className="mLeft15 hoverColorPrimary"
                  title={_l('取消')}
                  onClick={() => cancelPartition(id)}
                >
                  <Icon icon="delete" className="Font16" />
                </button>
              </div>
            </div>
            {revision !== undefined && <PartitionEntries processId={processId} sequenceId={id} revision={revision} />}
          </div>
        );
      })}
    </DialogWarp>
  );
}

export default function SerialProcessDialog({
  processId,
  onClose = () => {},
  isPartitionSerial,
}: Omit<DialogProps, 'onClose'> & { onClose?: () => void; isPartitionSerial?: boolean }) {
  const Queue = isPartitionSerial ? PartitionQueue : SerialQueue;
  return <Queue key={processId} processId={processId} onClose={onClose} />;
}
