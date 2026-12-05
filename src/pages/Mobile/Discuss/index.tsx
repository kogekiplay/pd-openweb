import type { FormControl } from 'src/utils/controlTypes';
import cx from 'classnames';
import _ from 'lodash';
import MobilePopup from 'ming-ui/components/MobilePopup';
import DiscussInfo from './DiscussInfo';

interface DiscussRouteParams {
  appId?: string | undefined;
  worksheetId?: string | undefined;
  rowId?: string | undefined;
  viewId?: string | undefined;
}

interface DiscussProps extends DiscussRouteParams {
  isModal?: boolean | undefined;
  match?: { params: DiscussRouteParams } | undefined;
  projectId?: string | undefined;
  discussionCount?: number | undefined;
  getDiscussionsCount?: (() => void) | undefined;
  className?: string | undefined;
  visible?: boolean | undefined;
  onClose?: (() => void) | undefined;
  onAddCount?: (() => void) | undefined;
  originalData?: FormControl[] | undefined;
  formData?: FormControl[] | undefined;
}

export default (props: DiscussProps) => {
  const { isModal, match, appId, worksheetId, rowId, viewId, projectId, discussionCount, getDiscussionsCount } = props;
  const { className, visible, onClose, onAddCount = _.noop, originalData } = props;

  if (isModal) {
    if (!visible) return null;

    return (
      <MobilePopup
        className={cx('mobileModal full', className)}
        onClose={onClose}
        visible={visible}
        layerId={`discussInfos-${rowId}`}
      >
        {rowId && (
          <DiscussInfo
            isModal={true}
            match={{ params: { appId, worksheetId, rowId, viewId } }}
            onClose={onClose}
            onAddCount={onAddCount}
            originalData={originalData}
            projectId={projectId}
            discussionCount={discussionCount}
            getDiscussionsCount={getDiscussionsCount}
            {...props}
          />
        )}
      </MobilePopup>
    );
  } else {
    return <DiscussInfo match={match} isModal={false} onAddCount={onAddCount} {...props} />;
  }
};
