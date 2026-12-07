import { useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, SvgIcon } from 'ming-ui';
import instanceVersionApi from 'src/pages/workflow/api/instanceVersion';
import { SidebarWrap } from './styled';

type ProcessFilterApp = { id?: string; name?: string; iconUrl?: string; iconColor?: string; [field: string]: any };
type ProcessFilterProcess = { id: string; name: string; count: number };
type ProcessFilterItem = { app: ProcessFilterApp; processes: ProcessFilterProcess[]; count?: number; [field: string]: any };

const Wrap = styled.div`
  .appIcon {
    width: 28px;
    height: 28px;
    justify-content: center;
    border-radius: var(--radius-sm);
  }
`;

const SelectApp = (props: { list: ProcessFilterItem[]; onChange(item: ProcessFilterItem): void; app?: ProcessFilterApp; onClose(): void }) => {
  const { app = {}, onChange, list, onClose } = props;
  const selectAppId = app.id;
  return (
    <SidebarWrap className="flexColumn">
      <div className="flexRow alignItemsCenter">
        <div className="flexRow alignItemsCenter flex">
          <Icon
            icon="backspace"
            className="textTertiary Font20 mRight4"
            style={{ width: 36, height: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}
            onClick={onClose}
          />
          <div className="textTertiary Font13 flex ellipsis">{_l('应用')}</div>
        </div>
        <Icon icon="close" className="textTertiary close" onClick={onClose} />
      </div>
      <div className="flex overflowY mTop10">
        {list.map(item => {
          const { app } = item;
          return (
            <div
              key={app.id}
              className="appItem flexRow alignItemsCenter pTop10 pBottom10"
              onClick={() => {
                onChange(item);
                onClose();
              }}
            >
              <div
                className="appIcon flexRow alignItemsCenter justifyContentCenter"
                style={{ backgroundColor: app.iconColor }}
              >
                <SvgIcon url={app.iconUrl} fill="var(--color-white)" size={20} />
              </div>
              <div className="flex mLeft10 mRight10 ellipsis Font15">{app.name}</div>
              {selectAppId === app.id && <Icon icon="done" className="colorPrimary Font18 mRight8" />}
              <div className="textSecondary">{item.count}</div>
            </div>
          );
        })}
      </div>
    </SidebarWrap>
  );
};

const Process = (props: { processes: ProcessFilterProcess[]; [prop: string]: any }) => {
  const { processId, app, processes, onChange, onClose } = props;
  return (
    <SidebarWrap className="flexColumn">
      <div className="flexRow alignItemsCenter">
        <div className="flexRow alignItemsCenter flex">
          <Icon
            icon="backspace"
            className="textTertiary Font20 mRight4"
            style={{ width: 36, height: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}
            onClick={onClose}
          />
          <div className="textTertiary Font13 flex ellipsis">{app.name}</div>
        </div>
        <Icon icon="close" className="textTertiary close" onClick={onClose} />
      </div>
      <div className="flex overflowY mTop10">
        {processes.map(item => (
          <div
            key={item.id}
            className="flexRow alignItemsCenter pTop10 pBottom10"
            onClick={() => {
              if (processId === item.id) {
                onChange({
                  processId: undefined,
                });
              } else {
                onChange({
                  apkId: app.id,
                  processId: item.id,
                });
              }

              onClose();
            }}
          >
            <div className="flex mRight10 ellipsis">{item.name}</div>
            {processId === item.id && <Icon icon="done" className="colorPrimary Font18 mRight8" />}
            <div className="textSecondary">{item.count}</div>
          </div>
        ))}
      </div>
    </SidebarWrap>
  );
};

export default (props: Record<string, any>) => {
  const { visible, todoListFilterParam, requestAppId, apkId, processId, onChange } = props;
  const [loading, setLoading] = useState(true);
  const [appVisible, setAppVisible] = useState(false);
  const [processVisible, setProcessVisible] = useState(false);
  const [list, setList] = useState<ProcessFilterItem[]>([]);
  const [app, setApp] = useState<ProcessFilterItem | null | undefined>(null);
  const currentSelectAppId = apkId || requestAppId;

  useEffect(() => {
    if (visible && _.isEmpty(list)) {
      setLoading(true);
      instanceVersionApi.getTodoListFilter(todoListFilterParam).then(data => {
        if (requestAppId) {
          setApp(_.find(data, { app: { id: requestAppId } }));
        }

        setList(data);
        setLoading(false);
      });
    }
  }, [visible]);

  const selectAppInfo = _.find(list, { app: { id: currentSelectAppId } });
  const selectProcess = selectAppInfo ? _.find(selectAppInfo.processes, { id: processId }) || {} : {};

  return (
    <Wrap className="flexColumn mBottom20">
      <div className="Font14 bold mBottom10 flexRow alignItemsCenter">
        <div>{_l('应用/流程')}</div>
      </div>
      {loading ? (
        <LoadDiv size="middle" />
      ) : (
        <div>
          <div className="flexRow alignItemsCenter pBottom10" onClick={() => !requestAppId && setAppVisible(true)}>
            <div className={cx('flex Font14 bold', { textTertiary: !_.get(selectAppInfo, 'app.id') })}>
              {_l('应用')}
            </div>
            <div className="flexRow alignItemsCenter flex justifyContentRight">
              <div className="colorPrimary ellipsis">{_.get(selectAppInfo, 'app.name')}</div>
              {!requestAppId && <Icon icon="arrow-right-border" className="Font18 textPlaceholder" />}
            </div>
          </div>
          {appVisible && (
            <SelectApp
              app={selectAppInfo ? selectAppInfo.app : {}}
              onChange={item => {
                const { app } = item;
                onChange({ apkId: app.id, processId: undefined });
                setApp(item);
              }}
              list={list}
              onClose={() => setAppVisible(false)}
            />
          )}
          {currentSelectAppId && (
            <div className="flexRow alignItemsCenter pTop10 pBottom10" onClick={() => setProcessVisible(true)}>
              <div className={cx('flex Font14 bold', { textTertiary: false })}>{_l('流程')}</div>
              <div className="flexRow alignItemsCenter flex justifyContentRight">
                <div className="colorPrimary ellipsis">{_.get(selectProcess, 'name')}</div>
                <Icon icon="arrow-right-border" className="Font18 textPlaceholder" />
              </div>
            </div>
          )}
          {processVisible && (
            <Process
              processId={processId}
              app={app!.app}
              processes={app!.processes}
              onChange={onChange}
              onClose={() => setProcessVisible(false)}
            />
          )}
        </div>
      )}
    </Wrap>
  );
};
