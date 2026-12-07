import React, { useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Button, Dialog, Icon } from 'ming-ui';
import 'src/pages/integration/svgIcon';
import { navigateTo } from 'src/router/navigateTo';
import { getCurrentProject } from 'src/utils/project';
import ConfigForm from '../../../components/configForm';
import ConfigGuide from '../../../components/configGuide';
import { DATABASE_TYPE, DETAIL_TYPE, ROLE_TYPE, SOURCE_DETAIL_TAB_LIST } from '../../../constant';
import { isSuccessfulDatasourceUpdate } from '../../../requestResult';
import dataSourceApi from '../../../services/datasource';
import { getSensitiveRequestErrorMessages } from '../../../services/sensitiveRequest';
import { getExtraParams } from '../../../utils';
import TimingSettingList from '../TimingSettingList';
import UsageDetail from '../UsageDetail';

const AddOrEditSourceWrapper = styled.div`
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 999;
  background-color: var(--color-background-secondary);
  display: flex;
  flex-direction: column;
`;

const HeaderWrapper = styled.div`
  display: flex;
  z-index: 1;
  height: 64px;
  min-height: 64px;
  justify-content: space-between;
  align-items: center;
  background-color: var(--color-background-primary);
  box-shadow: var(--shadow-sm);

  .headerLeft {
    display: flex;
    align-items: center;
    padding-left: var(--space-8);
    cursor: pointer;
  }

  .headerMiddle {
    box-sizing: border-box;

    ul {
      /* text-align: center; */
      li {
        display: inline-block;
        margin: 0 18px;
        box-sizing: border-box;
        border-bottom: 3px solid transparent;
        a {
          color: var(--color-text-title);
          display: inline-block;
          height: 64px;
          padding: 26px var(--space-5) var(--space-3) var(--space-5);
          font-size: 15px;
          font-weight: 600;
        }
        &.isCur {
          border-bottom: 3px solid var(--color-primary);
          a {
            color: var(--color-primary-text);
          }
        }
      }
    }
  }

  .headerRight {
    display: inline-flex;
    padding-right: var(--space-8);
    width: 120px;

    .saveButton {
      height: 36px;
      min-width: 88px;

      &.disabled {
        background: var(--color-primary-light) !important;
      }
    }
  }
`;

const ContentWrapper = styled.div`
  display: flex;
  height: 100%;
  background-color: var(--color-background-secondary);

  .configForm {
    flex: 2;
    height: calc(100vh - 64px);
    height: calc(100dvh - 64px);
    overflow: auto;
    padding: 0px 80px;
    background-color: var(--color-background-primary);
    font-size: var(--font-sm);
  }

  .configGuide {
    flex: 1;
    padding: var(--space-5);
    height: calc(100vh - 50px);
    height: calc(100dvh - 50px);
    min-width: 400px;
    overflow: auto;
  }
`;

interface DataSourceDetail {
  id?: string | undefined;
  type?: string | undefined;
  fromType?: string | undefined;
  formData?: { roleType: string; name?: string; address?: string; post?: string | number; user?: string; password?: string; initDb?: string; connectOptions?: unknown; cdcParams?: unknown; enableSsh?: boolean; sshConfigId?: string };
  [key: string]: unknown;
}

interface AddOrEditSourceProps {
  source?: DataSourceDetail | undefined;
  onRefresh?: (state: never) => void;
  isCreateDialog?: boolean | undefined;
  onClose?: () => void;
  match?: { params?: { sourceId?: string | undefined; type?: string | undefined } } | undefined;
}

export default function AddOrEditSource(props: AddOrEditSourceProps) {
  const { source, onRefresh, isCreateDialog, onClose } = props;
  const { sourceId, type } = (props.match || {}).params || {};
  const currentProject = getCurrentProject(localStorage.getItem('currentProjectId')) || {};
  const [currentTab, setCurrentTab] = useState(type || DETAIL_TYPE.SETTING);
  const [dataSource, setDataSource] = useState(isCreateDialog ? source! : {});
  const [saveDisabled, setSaveDisabled] = useState(true);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [noExistSource, setNoExistSource] = useState(false);
  const [saving, setSaving] = useState(false);
  const postParams = useRef<Record<string, unknown> | null>(null);
  const requestPending = useRef<AbortController | null>(null);

  useEffect(() => () => {
    requestPending.current?.abort();
    requestPending.current = null;
  }, []);

  useEffect(() => {
    if (!isCreateDialog) {
      // 获取数据源详情信息
      dataSourceApi
        .getDatasource({
          projectId: currentProject.projectId,
          datasourceId: sourceId,
        })
        .then(res => {
          if (res) {
            if (res.errorMsgList) {
              setNoExistSource(true);
              alert(_l('数据源不存在'), 2);
              setTimeout(() => navigateTo('/integration/source'), 5000);
            } else {
              const detail = {
                ...res,
                address: res.hosts[0].split(':')[0],
                post: res.hosts[0].split(':')[1],
                type: res.dsTypeInfo,
                roleType: JSON.stringify(
                  res.roleType ? (res.roleType === 'ALL' ? [ROLE_TYPE.SOURCE, ROLE_TYPE.DEST] : [res.roleType]) : [],
                ),
              };
              setDataSource({ formData: detail, ...res.dsTypeInfo });
            }
          }
        });
    }
  }, []);

  const saveDatasource = async (create: boolean, params: Record<string, unknown>) => {
    if (requestPending.current) return;
    const controller = new AbortController();
    requestPending.current = controller;
    setSaving(true);
    const failure = create ? _l('数据源创建失败') : _l('数据源修改失败');
    try {
      const submit = create ? dataSourceApi.addDatasource : dataSourceApi.updateDatasource;
      const result = await submit(params, { abortController: controller });
      if (controller.signal.aborted) return;
      if (!isSuccessfulDatasourceUpdate(result)) {
        alert(failure, 2);
        return;
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        const [message] = getSensitiveRequestErrorMessages(error, failure);
        if (message) alert(message, 2);
      }
      return;
    } finally {
      if (requestPending.current === controller) {
        requestPending.current = null;
        setSaving(false);
      }
    }

    if (create) {
      alert(_l('数据源创建成功'));
      onClose!();
      (onRefresh as () => void)();
    } else {
      alert(_l('数据源修改成功'));
      setDialogVisible(false);
      navigateTo('/integration/source');
    }
  };

  const onSave = () => {
    const { formData } = dataSource as DataSourceDetail & { formData: NonNullable<DataSourceDetail['formData']> };
    const roleTypeArr = JSON.parse(formData.roleType);

    const params = {
      projectId: currentProject.projectId,
      name: formData.name,
      hosts: [`${formData.address}:${formData.post}`],
      user: formData.user,
      password: formData.password,
      initDb: formData.initDb,
      connectOptions: formData.connectOptions,
      cdcParams: formData.cdcParams,
      type: dataSource.type,
      fromType: dataSource.fromType,
      roleType: roleTypeArr.length > 1 ? 'ALL' : roleTypeArr[0],
      extraParams: getExtraParams(dataSource.type, formData),
      enableSsh: formData.enableSsh,
      sshConfigId: formData.sshConfigId,
    };
    if (!isCreateDialog) {
      postParams.current = params;
      setDialogVisible(true);
    } else {
      void saveDatasource(true, params);
    }
  };

  return (
    <AddOrEditSourceWrapper>
      <HeaderWrapper>
        <div className="headerLeft" onClick={isCreateDialog ? onClose : () => navigateTo('/integration/source')}>
          <Icon icon="backspace" className="textSecondary Font22 bold" />
          <span className="textPrimary Font16 bold pLeft10">
            {isCreateDialog ? _l('创建数据源') : _l('编辑数据源')}
          </span>
        </div>

        {!isCreateDialog && (
          <div className="headerMiddle">
            <ul>
              {SOURCE_DETAIL_TAB_LIST.filter(
                item => !(item.key === DETAIL_TYPE.TIMING_SETTING && dataSource.type !== DATABASE_TYPE.HANA),
              ).map((item, index) => {
                return (
                  <li
                    key={index}
                    className={cx({
                      isCur: item.key === currentTab || (!currentTab && item.key === DETAIL_TYPE.SETTING),
                    })}
                    onClick={() => setCurrentTab(item.key)}
                  >
                    <a className="pLeft18">{item.text}</a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <div className="headerRight">
          {currentTab === DETAIL_TYPE.SETTING && (
            <Button
              type="primary"
              size="small"
              className={cx('saveButton', { disabled: saveDisabled || saving })}
              disabled={saveDisabled || saving}
              onClick={onSave}
            >
              {_l('保存')}
            </Button>
          )}
          {dialogVisible && (
            <Dialog
              title={_l('修改数据源')}
              visible={dialogVisible}
              description={
                <div>
                  <span>{_l('修改后，相关的同步任务可能会终止')}</span>
                  <a
                    className="mLeft10"
                    onClick={() => {
                      setCurrentTab(DETAIL_TYPE.USE_DETAIL);
                      setDialogVisible(false);
                    }}
                  >
                    {_l('查看使用详情')}
                  </a>
                </div>
              }
              okText={_l('修改')}
              onOk={() => {
                if (postParams.current) void saveDatasource(false, { ...postParams.current, id: sourceId });
              }}
              onCancel={() => {
                requestPending.current?.abort();
                setDialogVisible(false);
              }}
            />
          )}
        </div>
      </HeaderWrapper>

      {!noExistSource && (
        <React.Fragment>
          {currentTab === DETAIL_TYPE.SETTING && (
            <ContentWrapper>
              <div className="configForm">
                <ConfigForm
                  {...props}
                  currentProjectId={currentProject.projectId}
                  connectorConfigData={{ source: dataSource }}
                  setConnectorConfigData={(result: { source: DataSourceDetail }) => setDataSource(result.source)}
                  roleType="source"
                  isCreateConnector={false}
                  isEditSource={!isCreateDialog}
                  setSaveDisabled={setSaveDisabled}
                />
              </div>
              <div className="configGuide">
                <ConfigGuide source={dataSource} current="source" />
              </div>
            </ContentWrapper>
          )}

          {currentTab === DETAIL_TYPE.TIMING_SETTING && (
            <TimingSettingList
              {...(currentProject.projectId === undefined ? {} : { projectId: currentProject.projectId })}
              sourceId={sourceId}
              onViewUseDetail={() => setCurrentTab(DETAIL_TYPE.USE_DETAIL)}
            />
          )}

          {currentTab === DETAIL_TYPE.USE_DETAIL && (
            <UsageDetail
              {...(currentProject.projectId === undefined ? {} : { projectId: currentProject.projectId })}
              sourceId={sourceId}
            />
          )}
        </React.Fragment>
      )}
    </AddOrEditSourceWrapper>
  );
}
