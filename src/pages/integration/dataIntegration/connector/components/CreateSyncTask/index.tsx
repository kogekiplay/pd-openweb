import { useState } from 'react';
import _ from 'lodash';
import onlySyncBg from 'staticfiles/images/onlySync.png';
import syncWithDealBg from 'staticfiles/images/syncWithDeal.png';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Radio } from 'ming-ui';
import taskFlowApi from 'src/pages/integration/api/taskFlow';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import { navigateTo } from 'src/router/navigateTo';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import { DATABASE_TYPE, SYNC_TYPE } from '../../../constant';
import OnlySyncStep from '../OnlySyncStep';

const SyncTaskWrapper = styled.div`
  display: flex;
  height: 100%;
  background-color: var(--color-background-primary);
  overflow: auto;
  .selectCreateType {
    margin: 0 auto;
    .titleText {
      font-size: 17px;
      font-weight: 600;
      margin-top: var(--space-8);
    }
  }

  .selectItem {
    width: 100%;
    font-size: var(--font-sm);
    &.ant-select,
    & .ant-select {
      --ant-select-border-size: 1px !important;
      --ant-select-border-color: var(--color-border-tertiary) !important;
      --ant-select-border-radius: var(--radius-sm) !important;
      box-shadow: none !important;
    }
    .ant-select-content {
      min-height: 36px;
      padding: 2px 11px !important;
    }
    &.ant-select-focused {
      &.ant-select,
      & .ant-select {
        --ant-select-border-color: var(--color-primary) !important;
      }
    }
    &.disabled {
      &.ant-select,
      & .ant-select {
        --ant-select-border-size: 0;
      }
    }
  }
  .tabNav {
    height: 32px;
    width: fit-content;
    border: 2px solid var(--color-border-secondary);
    border-radius: var(--radius-lg);
    padding: 0 var(--space-4);
    cursor: pointer;
    span {
      font-weight: 600;
      line-height: 28px;
    }
    &:hover {
      border-color: var(--color-primary);
    }
  }
  .titleItem {
    display: inline-flex;
    height: 24px;
    align-items: center;
    .iconWrapper {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      width: 24px;
      height: 24px;
      margin-right: var(--space-2);
      border-radius: var(--radius-sm);
      background: var(--color-primary-transparent);
      .svg-icon {
        width: 16px;
        height: 16px;
      }
    }
    span {
      font-size: var(--font-md);
      font-weight: 600;
      line-height: 24px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
`;

const CardWrapper = styled.div`
  display: flex;
  justify-content: space-between;
  width: 800px;
  height: 200px;
  background: var(--color-background-primary);
  border: 2px solid var(--color-border-secondary);
  border-radius: var(--radius-lg);
  padding: var(--space-8);
  margin-top: var(--space-4);
  cursor: pointer;

  .Radio-text {
    font-size: 17px;
    font-weight: 500;
  }
  &:hover {
    border-color: var(--color-primary);
  }
`;

type Connector = { id: string; type: string; className?: string; iconBgColor?: string; formData?: object };

export default function CreateSyncTask(props: {
  currentProjectId: string;
  source: Connector;
  dest: Connector;
  [key: string]: unknown;
}) {
  const { currentProjectId, source, dest } = props;
  const [syncType, setSyncType] = useState(SYNC_TYPE.NO_SELECT);

  const onInitTaskFlow = () => {
    const extraConfig =
      source.type === DATABASE_TYPE.KAFKA
        ? {
            dbName: _.get(source, ['formData', 'extraParams', 'topic']),
            tableName: _.get(source, ['formData', 'extraParams', 'topic']),
          }
        : {};
    const data = {
      projectId: currentProjectId,
      owner: md.global.Account.accountId,
      sourceNode: {
        nodeId: uuidv4(),
        name: _l('源表节点'),
        nodeType: 'SOURCE_TABLE',
        config: {
          datasourceId: source.id,
          appId: source.type === DATABASE_TYPE.APPLICATION_WORKSHEET ? source.id : undefined,
          dsType: source.type,
          className: source.className,
          iconBgColor: source.iconBgColor,
          ...extraConfig,
        },
      },
      destNode: {
        nodeId: uuidv4(),
        name: _l('目的地节点'),
        nodeType: 'DEST_TABLE',
        config: {
          dataDestId: dest.id,
          appId: dest.type === DATABASE_TYPE.APPLICATION_WORKSHEET ? dest.id : undefined,
          dsType: dest.type,
          className: dest.className,
          iconBgColor: dest.iconBgColor,
        },
      },
    };
    taskFlowApi.initEmpty(data).then(res => {
      if (res.id) {
        navigateTo(`/integration/taskCon/${res.id}`);
      }
    });
  };

  const featureType = getFeatureStatus(currentProjectId, VersionProductType.dataIntegrationETL);

  return (
    <SyncTaskWrapper>
      {syncType === SYNC_TYPE.NO_SELECT && (
        <div className="selectCreateType">
          <p className="titleText">{_l('选择创建方式')}</p>
          <CardWrapper onClick={() => setSyncType(SYNC_TYPE.ONLY_SYNC)}>
            <div>
              <Radio text={_l('仅同步数据')} checked={syncType === 'onlySync'} />
              <div className="textTertiary mTop8 mLeft30">
                {_l('批量创建同步任务，(后续可在任务列表中添加数据处理步骤）')}
              </div>
            </div>
            <img src={onlySyncBg} width={330} />
          </CardWrapper>
          {!!featureType && (
            <CardWrapper
              onClick={() => {
                if (featureType === '2') {
                  buriedUpgradeVersionDialog(currentProjectId, VersionProductType.dataIntegrationETL);
                  return;
                }

                onInitTaskFlow();
              }}
            >
              <div>
                <Radio text={_l('同步时需要对数据进行处理')} checked={syncType === SYNC_TYPE.SYNC_WITH_DEAL} />
                <div className="textTertiary mTop8 mLeft30">{_l('创建单个同步任务，并立即对其添加数据处理步骤')}</div>
              </div>
              <img src={syncWithDealBg} width={330} />
            </CardWrapper>
          )}
        </div>
      )}
      {syncType === SYNC_TYPE.ONLY_SYNC && <OnlySyncStep {...props} onClose={() => setSyncType(SYNC_TYPE.NO_SELECT)} />}
      {/* {syncType === SYNC_TYPE.SYNC_WITH_DEAL && (
        <SyncWithDeal {...props} onClose={() => setSyncType(SYNC_TYPE.NO_SELECT)} />
      )} */}
    </SyncTaskWrapper>
  );
}
