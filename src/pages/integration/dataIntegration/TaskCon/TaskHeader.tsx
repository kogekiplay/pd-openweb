import type { CSSProperties } from 'react';
import { useEffect } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon, Input } from 'ming-ui';
import { taskTabList } from 'src/pages/integration/config.js';
import 'src/pages/workflow/components/Switch/index.less';
import { navigateTo } from 'src/router/navigateTo';

const STATUS2TEXT: Record<string, string> = {
  active: _l('运行中'),
  close: _l('已关闭'),
};
const Wrap = styled.div`
  display: flex;
  width: 100%;
  box-sizing: border-box;
  padding: 0 var(--space-5);
  height: 55px;
  box-shadow: var(--shadow-md);
  align-items: center;
  background: var(--color-background-primary);
  z-index: 1;
  .back {
    cursor: pointer;
    margin-right: 15px;
    width: 20px;
    display: block;
    color: var(--color-text-secondary);
    &:hover {
      color: var(--color-primary-text);
    }
  }
  .title {
    font-size: var(--font-lg);
    font-weight: 400;
    color: var(--color-text-title);
  }
  .tabCon {
    display: flex;
    li {
      padding: 0 5px;
      margin: 0 10px;
      height: 55px;
      font-weight: 400;
      color: var(--color-text-tertiary);
      line-height: 54px;
      &.isCur,
      &:hover {
        font-weight: 600;
        color: var(--color-primary-text);
        border-bottom: 3px solid var(--color-primary);
      }
    }
  }
  .publishBtn {
    box-sizing: border-box;
    padding: 0 22px;
    line-height: 36px;
    margin-right: var(--space-4);
    border: 1px solid var(--color-primary);
    color: var(--color-primary-text);
    cursor: pointer;
    border-radius: var(--radius-sm);
    text-align: center;
    font-weight: 600;
    &:hover {
      background: var(--color-primary);
      color: var(--color-white);
    }
  }
  .disable,
  .disable:hover {
    background: var(--color-text-disabled);
    background-color: var(--color-text-disabled) !important;
    border: 1px solid var(--color-text-disabled);
    border-color: var(--color-text-disabled);
    cursor: not-allowed !important;
    color: var(--color-white);
  }
  .workflowStatusWrap {
    .disable,
    .disable:hover {
      .iconWrap .workflowSwitchIcon-active {
        color: var(--color-text-disabled) !important;
      }
    }
  }
`;

type HeaderProps = {
  onBack?: (() => void) | undefined;
  onChangeTitle: (title: string) => void;
  onChangeTab: (tab: (typeof taskTabList)[number]['type']) => void;
  tab: (typeof taskTabList)[number]['type'];
  title?: string | undefined;
  flowData?: { taskStatus?: string | undefined } | undefined;
  publishTask: () => void;
  isNew?: boolean | undefined;
  isUpdate?: boolean | undefined;
  changeTask: (status: 'STOP' | 'RUNNING') => void;
  updating?: boolean | undefined;
  currentProjectId?: string | undefined;
  flowId?: string | undefined;
};

export default function Header(props: HeaderProps) {
  const { onBack, onChangeTab, tab, flowData = {}, publishTask, isNew, isUpdate, changeTask, updating } = props;
  const { taskStatus } = flowData;
  const [{ showInput, title, status }, setState] = useSetState({
    showInput: false,
    title: props.title || _l('数据同步任务'),
    status: taskStatus === 'RUNNING' ? 'active' : 'close',
  });
  useEffect(() => {
    const { flowData = {} } = props;
    const { taskStatus } = flowData;
    setState({
      title: props.title || _l('数据同步任务'),
      status: taskStatus === 'RUNNING' ? 'active' : 'close',
    });
  }, [props]);
  return (
    <Wrap className="alignItemsCenter flexRow">
      <div className="flex flexRow alignItemsCenter">
        {/* <ActWrap
          className="act InlineBlock TxtMiddle TxtCenter mLeft0 mRight32 Hand LineHeight36"
          onClick={() => {
            onBack();
          }}
        >
          <Icon icon="backspace" className="Font16" />
        </ActWrap> */}
        <Icon
          icon="backspace"
          className="Font20 back"
          onClick={() => {
            onBack && onBack();
            navigateTo('/integration/task');
          }}
        />
        {showInput ? (
          <Input
            autoFocus
            className="flex mRight20"
            defaultValue={title}
            onBlur={e => {
              props.onChangeTitle(e.target.value.trim());
              setState({
                showInput: false,
              });
            }}
            onKeyDown={event => {
              if (event.which === 13) {
                setState({
                  title: event.currentTarget.value,
                });
              }
            }}
          />
        ) : (
          <span
            className="title ellipsis"
            onClick={() => {
              setState({
                showInput: true,
              });
            }}
          >
            {title}
          </span>
        )}
      </div>
      <ul className="tabCon">
        {taskTabList.map((o, index) => {
          return (
            <li
              key={index}
              className={cx('Hand Font16', { isCur: tab === o.type })}
              onClick={() => {
                if (tab === o.type) {
                  return;
                }

                onChangeTab(o.type);
              }}
            >
              {o.txt}
            </li>
          );
        })}
      </ul>
      <div
        className="flex flexRow"
        style={{
          'justify-content': 'flex-end',
        } as CSSProperties & { 'justify-content': string }}
      >
        {(isNew || isUpdate) && (
          <span
            className={cx('publishBtn InlineBlock Hand', { disable: updating })}
            onClick={() => {
              if (updating) {
                return;
              }

              publishTask();
            }}
          >
            {isNew ? _l('发布') : isUpdate ? _l('更新发布') : ''}
          </span>
        )}
        {!isNew && (
          <div className="workflowStatusWrap">
            <div
              className={cx('switchWrap', `switchWrap-${status}`, { disable: updating })}
              onClick={() => {
                if (updating) {
                  return;
                }

                changeTask(taskStatus === 'RUNNING' ? 'STOP' : 'RUNNING');
              }}
            >
              <div className={cx('contentWrap', `contentWrap-${status}`)}>
                <div>{STATUS2TEXT[status]}</div>
              </div>
              <div className={cx('iconWrap', `iconWrap-${status}`)}>
                <Icon icon="hr_ok" className={cx('Font20 textDisabled', `workflowSwitchIcon-${status}`)} />
              </div>
            </div>
          </div>
        )}
      </div>
    </Wrap>
  );
}
