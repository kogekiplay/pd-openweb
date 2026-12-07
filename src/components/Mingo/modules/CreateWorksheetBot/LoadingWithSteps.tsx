import styled from 'styled-components';
import { Icon } from 'ming-ui';
import LoadingDots from 'src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/LoadingDots';
import { STEP_STATUS } from './config';

const Con = styled.div`
  font-size: var(--font-md);
  color: var(--color-text-secondary);
  .loading-step:not(:first-child) {
    margin-top: 6px;
  }
`;

export function getStepStatusText(stepStatus: number) {
  switch (stepStatus) {
    case STEP_STATUS.GET_WORKSHEET_NAME_AND_ICON:
      return _l('获取工作表图标');
    case STEP_STATUS.CREATING_WORKSHEET:
      return _l('创建工作表');
    case STEP_STATUS.CREATING_WORKSHEET_WIDGETS:
      return _l('生成表单字段');
  }

  return undefined;
}

export default function LoadingWithSteps({ stepStatus }: { stepStatus: number }) {
  return (
    <Con className="t-flex t-flex-col">
      {[STEP_STATUS.GET_WORKSHEET_NAME_AND_ICON, STEP_STATUS.CREATING_WORKSHEET, STEP_STATUS.CREATING_WORKSHEET_WIDGETS]
        .slice(0, stepStatus + 1)
        .map(status => (
          <div className="loading-step t-flex t-items-center" key={stepStatus}>
            {status === stepStatus ? (
              <LoadingDots dotNumber={3} />
            ) : (
              <Icon icon="ok" className="Font18" style={{ color: 'var(--color-success)' }} />
            )}
            <div className="mLeft5">{getStepStatusText(status)}</div>
          </div>
        ))}
    </Con>
  );
}
