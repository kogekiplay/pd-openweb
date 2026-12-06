import type { ComponentProps } from 'react';
import { Fragment } from 'react';
import { pathCompletion } from 'src/utils/common';
import { ApprovalProcessSettings } from '../components';
import { Icon } from 'ming-ui';

type ApprovalProcessProps = ComponentProps<typeof ApprovalProcessSettings> & {
  data: { triggerName?: string; triggerId?: string; appName?: string };
};

export default (props: ApprovalProcessProps) => {
  const { data } = props;

  return (
    <Fragment>
      <div className="flowDetailStartHeader flexColumn BGDarkBlue" style={{ height: 245 }}>
        <div className="flowDetailStartIcon flexRow" style={{ background: 'var(--color-overlay-ink-24)' }}>
          <Icon icon="approval" className="Font40 white" />
        </div>
        <div className="Font16 mTop10">{_l('发起审批流程')}</div>
        <div className="Font14 mTop10">{_l('对自动化工作流中的数据发起审批流程，实现业务自动化和人工审批的打通')}</div>
      </div>
      <div className="workflowDetailBox mTop20">
        <div className="Font13 bold">{_l('被以下工作流触发')}</div>
        <div className="Font13 mTop15 flexRow alignItemsCenter">
          <div className="ellipsis">
            {data.triggerName || <span style={{ color: 'var(--color-error-text)' }}>{_l('流程已删除')}</span>}
          </div>
          {data.triggerName && (
            <Icon icon="task-new-detail" className="mLeft5 Font12 colorPrimary hoverColorPrimaryDark pointer pointerEventsAuto" onClick={() => window.open(pathCompletion(`/workflowedit/${data.triggerId}`))} />
          )}
          <div className="flex" />
        </div>

        <div className="Font13 bold mTop20">{_l('发起审批的数据对象')}</div>
        <div className="workflowDetailDesc mTop10 subProcessDesc bold alignItemsCenter flexRow">
          <Icon icon="worksheet" className="textSecondary mRight8 Font16" />
          {_l('工作表“%0”', data.appName)}
        </div>

        <ApprovalProcessSettings {...props} />
      </div>
    </Fragment>
  );
};
