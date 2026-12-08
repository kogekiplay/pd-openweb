import type { MouseEventHandler, ReactNode } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';

interface WhiteNodeProps {
  className?: string;
  IconElement?: ReactNode;
  nodeId?: string | undefined;
  nodeName?: ReactNode;
  nodeDesc?: ReactNode;
  isComplete?: boolean;
  isCopy?: boolean | undefined;
  hasError?: boolean | undefined;
  isActive?: boolean;
  onClick?: MouseEventHandler<HTMLDivElement>;
}

export default ({
  className,
  IconElement,
  nodeId = undefined,
  nodeName,
  nodeDesc,
  isComplete,
  isCopy = undefined,
  hasError = undefined,
  isActive,
  onClick = () => {},
}: WhiteNodeProps) => {
  return (
    <div className="flexColumn">
      <section className="workflowBox" data-id={nodeId}>
        <div
          className={cx(
            'workflowItem',
            className,
            { workflowItemDisabled: isCopy },
            { errorShadow: hasError },
            { active: isActive },
          )}
          onMouseDown={onClick}
        >
          {IconElement && <div className="workflowAvatars flexRow">{IconElement}</div>}
          <div className="workflowContent TxtCenter">
            <div className="Font15 bold mTop15">{nodeName}</div>
            <div
              className={cx(
                'Font14 bold mTop5 flexRow alignItemsCenter justifyContentCenter',
                IconElement ? 'mBottom5' : 'mBottom15',
              )}
              style={{ color: isComplete ? 'var(--color-success-text)' : 'var(--color-primary-text)' }}
            >
              {isComplete && <Icon icon="done" className="Font16 mRight8" />}
              {nodeDesc}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
