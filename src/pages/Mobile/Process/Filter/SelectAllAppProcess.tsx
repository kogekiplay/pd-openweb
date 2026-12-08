import { useEffect, useState } from 'react';
import homeAppApi from 'api/homeApp';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, SvgIcon } from 'ming-ui';
import processVersionApi from 'src/pages/workflow/api/processVersion';
import { TYPES } from 'src/pages/workflow/WorkflowList/utils';
import { SidebarWrap } from './styled';

const Wrap = styled.div`
  .appIcon {
    width: 28px;
    height: 28px;
    justify-content: center;
    border-radius: var(--radius-sm);
  }
`;

type App = HapApi.MD.Entity.HomeApp.HomeAppDto;
type Project = HapApi.MD.Entity.HomeApp.ProjectForApp & { projectApps: App[] };
type ProcessType = (typeof TYPES)[number];
type Process = { id?: string | undefined; name?: string | undefined };
type Close = { onClose: () => void };

const SelectApp = (
  props: Close & {
    app?: App | undefined;
    onChange: (app: App) => void;
    validProject: Project[];
  },
) => {
  const { app, onChange, validProject, onClose } = props;
  const selectAppId = app?.id;
  return (
    <SidebarWrap className="flexColumn">
      <div className="flexRow alignItemsCenter">
        <div className="flexRow alignItemsCenter flex">
          <Icon
            icon="backspace"
            className="textTertiary Font20 mRight4"
            style={{
              width: 36,
              height: 36,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: -8,
            }}
            onClick={onClose}
          />
          <div className="textTertiary Font13 flex ellipsis">{_l('应用')}</div>
        </div>
        <Icon icon="close" className="textTertiary close" onClick={onClose} />
      </div>
      <div className="flex overflowY mTop10">
        {validProject.map(item => (
          <div key={item.projectId} className="mBottom20">
            <div className="textSecondary">{item.projectName}</div>
            {item.projectApps.map(app => (
              <div
                key={app.id}
                className="appItem flexRow alignItemsCenter pTop10 pBottom10"
                onClick={() => {
                  onChange(app);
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
                {selectAppId === app.id && <Icon icon="done" className="colorPrimary Font18" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </SidebarWrap>
  );
};

const SelectProcessType = (
  props: Close & {
    processType?: ProcessType | undefined;
    onChange: (type: ProcessType) => void;
  },
) => {
  const { processType, onChange, onClose } = props;
  return (
    <SidebarWrap className="flexColumn">
      <div className="flexRow alignItemsCenter">
        <div className="flexRow alignItemsCenter flex">
          <Icon
            icon="backspace"
            className="textTertiary Font20 mRight4"
            style={{
              width: 36,
              height: 36,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: -8,
            }}
            onClick={onClose}
          />
          <div className="textTertiary Font13 flex ellipsis">{_l('流程类型')}</div>
        </div>
        <Icon icon="close" className="textTertiary close" onClick={onClose} />
      </div>
      <div className="flex overflowY mTop10">
        {TYPES.map(item => (
          <div
            key={item.value}
            className="flexRow alignItemsCenter pTop10 pBottom10"
            onClick={() => {
              onChange(item);
              onClose();
            }}
          >
            <i className={`icon ${item.icon} textTertiary Font22 mRight5`} />
            <div className="flex mLeft10 mRight10 ellipsis Font14">{item.text}</div>
            {processType?.value === item.value && <Icon icon="done" className="colorPrimary Font18" />}
          </div>
        ))}
      </div>
    </SidebarWrap>
  );
};

const SelectProcess = (
  props: Close & {
    processList: Process[];
    process?: Process | undefined;
    onChange: (process: Process) => void;
  },
) => {
  const { processList, process = {}, onChange, onClose } = props;
  return (
    <SidebarWrap className="flexColumn">
      <div className="flexRow alignItemsCenter">
        <div className="flexRow alignItemsCenter flex">
          <Icon
            icon="backspace"
            className="textTertiary Font20 mRight4"
            style={{
              width: 36,
              height: 36,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: -8,
            }}
            onClick={onClose}
          />
          <div className="textTertiary Font13 flex ellipsis">{_l('流程')}</div>
        </div>
        <Icon icon="close" className="textTertiary close" onClick={onClose} />
      </div>
      <div className="flex overflowY mTop10">
        {processList.map(item => (
          <div
            key={item.id}
            className="flexRow alignItemsCenter pTop10 pBottom10"
            onClick={() => {
              if (process.id === item.id) {
                onChange({});
              } else {
                onChange(item);
              }

              onClose();
            }}
          >
            <div className="flex mLeft10 mRight10 ellipsis Font14">{item.name}</div>
            {process.id === item.id && <Icon icon="done" className="colorPrimary Font18" />}
          </div>
        ))}
        {!processList.length && <div className="centerAlign mTop20">{_l('暂无数据')}</div>}
      </div>
    </SidebarWrap>
  );
};

type Props = {
  visible?: boolean | undefined;
  requestAppId?: string | undefined;
  apkId?: string | undefined;
  processId?: string | undefined;
  onChange: (selection: { apkId?: string | undefined; processId?: string | undefined }) => void;
};

type Selection = { app?: App | undefined; processType?: ProcessType | undefined; process?: Process | undefined };

export default (props: Props) => {
  const { visible, requestAppId, apkId, onChange } = props;
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selectInfo, setSelectInfo] = useState<Selection>({});
  const [validProject, setValidProject] = useState<Project[]>([]);
  const [processList, setProcessList] = useState<Process[]>([]);
  const [appVisible, setAppVisible] = useState(false);
  const [processTypeVisible, setProcessTypeVisible] = useState(false);
  const [processVisible, setProcessVisible] = useState(false);
  const processType = selectInfo.processType?.value;
  const currentSelectAppId = selectInfo.app?.id;

  useEffect(() => {
    if (!visible || (selectInfo.app && (!requestAppId || selectInfo.app.id === requestAppId))) return undefined;
    let current = true;
    setLoading(true);
    setLoadFailed(false);
    homeAppApi.getAllHomeApp().then(
      data => {
        if (!current) return;
        const projects = (data.validProject || []).filter(
          (project): project is Project => !!project.projectApps?.length,
        );
        if (requestAppId) {
          const app = projects.flatMap(project => project.projectApps).find(app => app.id === requestAppId);
          setSelectInfo({ app });
          if (app) onChange({ apkId: requestAppId, processId: undefined });
        }
        setValidProject(projects);
        setLoading(false);
      },
      () => {
        if (!current) return;
        setLoadFailed(true);
        setLoading(false);
      },
    );
    return () => {
      current = false;
    };
  }, [visible, requestAppId]);

  useEffect(() => {
    if (!currentSelectAppId || !_.isString(processType)) return undefined;
    let current = true;
    const request = processType ? processVersionApi.list : processVersionApi.listAll;

    request({
      relationId: currentSelectAppId,
      processListType: processType || undefined,
    }).then(
      (data: { processList: Process[] }[]) => {
        if (current) setProcessList(_.flatten(data.map(n => n.processList)));
      },
      () => {
        if (current) setProcessList([]);
      },
    );
    return () => {
      current = false;
    };
  }, [processType, currentSelectAppId]);

  useEffect(() => {
    if (!apkId && !requestAppId) {
      setSelectInfo({});
    }
  }, [apkId, requestAppId]);

  return (
    <Wrap className="flexColumn mBottom20">
      <div className="Font14 bold mBottom15">{_l('应用筛选')}</div>
      {loading ? (
        <LoadDiv size="middle" />
      ) : loadFailed || (requestAppId && currentSelectAppId !== requestAppId) ? (
        <div className="textTertiary" role="status">
          {_l('应用不可用')}
        </div>
      ) : (
        <div>
          <div className="flexRow alignItemsCenter pBottom10" onClick={() => !requestAppId && setAppVisible(true)}>
            <div className={cx('flex Font14 bold', { textTertiary: !_.get(selectInfo, 'app.id') })}>{_l('应用')}</div>
            <div className="flexRow alignItemsCenter flex justifyContentRight">
              <div className="colorPrimary ellipsis">{_.get(selectInfo, 'app.name')}</div>
              {!requestAppId && <Icon icon="arrow-right-border" className="Font18 textPlaceholder" />}
            </div>
          </div>
          {appVisible && (
            <SelectApp
              app={selectInfo.app}
              onChange={app => {
                setSelectInfo(values => ({ ...values, app, processType: undefined, process: undefined }));
                onChange({ apkId: app.id, processId: undefined });
              }}
              validProject={validProject}
              onClose={() => setAppVisible(false)}
            />
          )}
          {_.get(selectInfo, 'app.id') && (
            <div className="flexRow alignItemsCenter pTop10 pBottom10" onClick={() => setProcessTypeVisible(true)}>
              <div className={cx('flex Font14 bold', { textTertiary: !_.get(selectInfo, 'processType.text') })}>
                {_l('流程类型')}
              </div>
              <div className="flexRow alignItemsCenter">
                <div className="colorPrimary ellipsis">{_.get(selectInfo, 'processType.text')}</div>
                <Icon icon="arrow-right-border" className="Font18 textPlaceholder" />
              </div>
            </div>
          )}
          {processTypeVisible && (
            <SelectProcessType
              processType={selectInfo.processType}
              onChange={processType => {
                setSelectInfo(values => ({ ...values, processType, process: undefined }));
                onChange({ processId: undefined });
              }}
              onClose={() => setProcessTypeVisible(false)}
            />
          )}
          {_.isString(processType) && (
            <div className="flexRow alignItemsCenter pTop10 pBottom10" onClick={() => setProcessVisible(true)}>
              <div className={cx('flex Font14 bold', { textTertiary: false })}>{_l('流程')}</div>
              <div className="flexRow alignItemsCenter flex justifyContentRight">
                <div className="colorPrimary ellipsis">{_.get(selectInfo, 'process.name')}</div>
                <Icon icon="arrow-right-border" className="Font18 textPlaceholder" />
              </div>
            </div>
          )}
          {processVisible && (
            <SelectProcess
              processList={processList}
              process={selectInfo.process}
              onChange={process => {
                setSelectInfo(values => ({ ...values, process }));
                onChange({ processId: process.id });
              }}
              onClose={() => setProcessVisible(false)}
            />
          )}
        </div>
      )}
    </Wrap>
  );
};
