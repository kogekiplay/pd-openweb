import { Fragment, useLayoutEffect } from 'react';
import _ from 'lodash';
import { browserIsMobile } from 'src/utils/common';
import StepItem from './components/StepItem';

type Step = import('react').ComponentProps<typeof StepItem>;
interface StepsProps {
  worksheetId?: Step['worksheetId'];
  rowId?: Step['rowId'];
  currentWork?: object | null | undefined;
  currentType?: Step['currentType'];
  works: Step['data'][];
  status: Step['status'];
  currents?: Step['currents'];
  onChangeCurrentWork?: Step['onChangeCurrentWork'];
  appId?: Step['appId'];
  projectId?: Step['projectId'];
  controls?: Step['controls'];
}

export default ({
  worksheetId,
  rowId,
  currentWork,
  currentType,
  works,
  status,
  currents = [],
  onChangeCurrentWork = () => {},
  appId,
  projectId,
  controls,
}: StepsProps) => {
  useLayoutEffect(() => {
    if (currentWork && !browserIsMobile()) {
      const $el = $(`#workflowStep_${(currentWork as { workId?: string }).workId}`);

      if ($el[0]) $el[0].scrollIntoView();
    }
  }, []);

  return (
    <Fragment>
      {works.map((item, index: number) => (
        <StepItem
          key={index}
          appId={appId}
          projectId={projectId}
          controls={controls}
          isLast={index === works.length - 1}
          data={item}
          currentWork={currentWork}
          currentType={currentType}
          worksheetId={worksheetId}
          rowId={rowId}
          status={status}
          currents={currents}
          onChangeCurrentWork={onChangeCurrentWork}
        />
      ))}
      {_.includes([2, 3, 4, 6], status) && (
        <div className="TxtCenter textSecondary mTop5" style={{ marginLeft: 34 }}>
          {_l('流程结束')}
        </div>
      )}
    </Fragment>
  );
};
