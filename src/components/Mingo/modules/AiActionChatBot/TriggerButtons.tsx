import { useMemo, useState } from 'react';
import { trim } from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import worksheetAjax from 'src/api/worksheet';
import CreateAIActionDialog from 'src/pages/FormSet/containers/AIAction/CreateAIActionDialog';

const Con = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0 var(--space-5);
  display: flex;
  flex-direction: column;
  .triggerButton {
    max-width: 100%;
    height: 36px;
    border-radius: var(--radius-pill);
    padding: 0 var(--space-3);
    display: inline-flex;
    align-items: center;
    color: var(--color-text-primary);
    font-weight: bold;
    cursor: pointer;
    border: 2px solid var(--color-border-primary);
    background-color: var(--color-background-primary);
    .icon {
      font-size: var(--font-lg);
      color: var(--color-text-secondary);
      margin-left: 10px;
    }
    &:hover {
      background-color: var(--color-background-hover);
      border-color: var(--color-border-secondary);
    }
  }
  .addActionButton {
    height: 36px;
    border-radius: var(--radius-pill);
    padding: 0 var(--space-3);
    display: inline-flex;
    align-items: center;
    color: var(--color-text-secondary);
    cursor: pointer;
    border: 2px dashed var(--color-border-primary);
    background-color: transparent;
    &:hover {
      background-color: var(--color-background-hover);
      border-color: var(--color-border-secondary);
    }
  }
  .emptyAction {
    flex: 1;
    min-height: 360px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding-bottom: 120px;
    text-align: center;
    .emptyIcon {
      width: 92px;
      height: 92px;
      border-radius: 50%;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--color-background-primary);
      box-shadow: 0 0 0 1px var(--color-border-secondary);
      color: var(--color-text-tertiary);
      font-size: 40px;
      margin-bottom: 36px;
    }
    .emptyDesc {
      max-width: 320px;
      line-height: 26px;
      color: var(--color-text-secondary);
      font-size: 15px;
      font-weight: 600;
      margin-bottom: 22px;
    }
  }
`;

interface TriggerButton {
  btnId?: string | undefined;
  name: string;
  desc?: string | undefined;
  advancedSetting?: { prompt?: string | undefined } | undefined;
}
interface TriggerButtonsProps {
  isCharge?: boolean | undefined;
  worksheetInfo: { appId?: string | undefined; worksheetId?: string | undefined; advancedSetting?: { actionsort?: string | undefined } | undefined };
  buttons?: TriggerButton[] | undefined;
  onChat?: ((button: TriggerButton) => void) | undefined;
  onReloadButtons?: (() => void) | undefined;
}
type SaveAction = Pick<TriggerButton, 'name' | 'desc' | 'advancedSetting'>;

export default function TriggerButtons({
  isCharge,
  worksheetInfo,
  buttons = [],
  onChat = () => {},
  onReloadButtons = () => {},
}: TriggerButtonsProps) {
  const [createAIActionDialogVisible, setCreateAIActionDialogVisible] = useState(false);

  const handleCreateAction = () => {
    if (window.isPublicApp) {
      alert(_l('预览模式下，不能操作'), 3);
      return;
    }

    setCreateAIActionDialogVisible(true);
  };

  const handleSave = (params: SaveAction) => {
    if (!trim(params.name)) {
      return;
    }

    worksheetAjax
      .saveWorksheetBtn({
        btnType: 1,
        appId: worksheetInfo.appId,
        worksheetId: worksheetInfo.worksheetId,
        workflowType: 1,
        isAllView: 1,
        ...params,
      })
      .then(() => {
        onReloadButtons();
      });
  };

  // 根据 actionsort 对 buttons 进行排序
  const sortedButtons = useMemo(() => {
    const actionsort = worksheetInfo?.advancedSetting?.actionsort;

    if (!actionsort) {
      return buttons;
    }

    try {
      const sortOrder = safeParse(actionsort);

      if (!Array.isArray(sortOrder) || sortOrder.length === 0) {
        return buttons;
      }

      // 创建一个 Map 来存储排序顺序
      const sortMap = new Map();
      sortOrder.forEach((id, index) => {
        sortMap.set(id, index);
      });

      // 按照 sortOrder 排序，不在排序数组中的按钮放在最后
      return [...buttons].sort((a, b) => {
        const indexA = sortMap.has(a.btnId) ? sortMap.get(a.btnId) : Infinity;
        const indexB = sortMap.has(b.btnId) ? sortMap.get(b.btnId) : Infinity;
        return indexA - indexB;
      });
    } catch (e) {
      console.error('解析 actionsort 失败:', e);
      return buttons;
    }
  }, [buttons, worksheetInfo?.advancedSetting?.actionsort]);

  const renderCreateActionButton = () => (
    <div className="addActionButton" onClick={handleCreateAction}>
      {_l('+ AI 动作')}
    </div>
  );

  return (
    <Con>
      {isCharge && !sortedButtons.length ? (
        <div className="emptyAction">
          <div className="emptyIcon">
            <Icon icon="auto_awesome" />
          </div>
          <div className="emptyDesc">
            {_l('根据当前记录内容，自动执行数据查询、字段更新、邮件发送等一系列复杂任务。')}
            <br />
            {_l('一键配置，即刻自动化。')}
          </div>
          {renderCreateActionButton()}
        </div>
      ) : (
        sortedButtons.map((item, index: number) => (
          <div className="mTop10" key={item.btnId || index}>
            <Tooltip title={item.desc || item.name}>
              <div className="triggerButton" onClick={() => onChat(item)}>
                <div className="ellipsis">{item.name}</div>
                <Icon icon="arrow_forward" />
              </div>
            </Tooltip>
          </div>
        ))
      )}
      {isCharge && !!sortedButtons.length && <div className="mTop10">{renderCreateActionButton()}</div>}
      {createAIActionDialogVisible && (
        <CreateAIActionDialog
          worksheetInfo={worksheetInfo}
          onCancel={() => setCreateAIActionDialogVisible(false)}
          onSuccess={(data: { name: string; description?: string | undefined; prompt?: string | undefined }) => {
            (handleSave as (params: SaveAction, legacyFlag: boolean) => void)({ ...data, desc: data.description, advancedSetting: { prompt: data.prompt || '' } }, true);
          }}
        />
      )}
    </Con>
  );
}
