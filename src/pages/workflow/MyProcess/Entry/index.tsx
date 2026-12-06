import { Component, type MouseEventHandler, type ReactNode } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import instance from 'src/pages/workflow/api/instanceVersion';
import store from 'src/redux/configureStore';
import './index.less';

type TodoCounts = Awaited<ReturnType<typeof fetchTodoCount>>;
interface EntryProps {
  countData?: Partial<TodoCounts>;
  type: string;
  className?: string;
  onClick: MouseEventHandler<HTMLDivElement>;
  renderContent?: (counts: { count: number | string | undefined; waitingExamine: number }, onClick: MouseEventHandler<HTMLDivElement>) => ReactNode;
  updateCountData: (counts: TodoCounts) => void;
}

async function fetchTodoCount(params: ApiArgs) {
  let list: number[];
  try {
    const result: unknown = await instance.getTodoCount(params);
    list = Array.isArray(result) ? result : [];
  } catch (error) {
    console.error('Failed to fetch workflow todo counts', error);
    list = [];
  }

  const [mySponsor = 0, , , waitingWrite = 0, waitingApproval = 0, waitingExamine = 0] = list;
  const waitingDispose = waitingWrite + waitingApproval;
  const myProcessCount = waitingDispose + waitingExamine;
  return { mySponsor, waitingWrite, waitingApproval, waitingExamine, waitingDispose, myProcessCount };
}

const pendingTodoCounts = new Map<string, ReturnType<typeof fetchTodoCount>>();

export const getTodoCount = (params: ApiArgs = {}) => {
  const key = JSON.stringify(params);
  const pending = pendingTodoCounts.get(key);
  if (pending) return pending;

  const request = fetchTodoCount(params).finally(() => pendingTodoCounts.delete(key));
  pendingTodoCounts.set(key, request);
  return request;
};

export default class Entry extends Component<EntryProps, any> {
  constructor(props: EntryProps) {
    super(props);
  }
  override componentDidMount() {
    getTodoCount().then(countData => {
      this.props.updateCountData(countData);
    });
  }
  override render() {
    const { countData, onClick, type, renderContent, className } = this.props;
    const count = countData ? (countData.waitingDispose! > 99 ? '99+' : countData.waitingDispose) : 0;
    const { waitingExamine = 0 } = countData || {};
    const isNative = ['native', 'integration'].includes(type);
    const { iconColor } = store.getState().appPkg;

    if (_.isFunction(renderContent)) {
      return renderContent({ count, waitingExamine }, onClick);
    }

    return (
      <Tooltip title={_l('流程待办')}>
        <div
          className={`myProcessHeader pointer mRight10 ${isNative ? 'textSecondary' : 'textWhite'} ${className}`}
          onClick={onClick}
        >
          <Icon icon={cx('task_alt', { appIcon: !isNative })} className="mRight5 Font20" />
          {!!count && (
            <span className={`count ${isNative ? 'native' : 'app'}`} style={{ color: isNative ? '' : iconColor }}>
              {count}
            </span>
          )}
          {!!waitingExamine && !count && <span className="weakCount"></span>}
        </div>
      </Tooltip>
    );
  }
}
