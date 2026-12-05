import type { RecordRow } from 'src/utils/controlTypes';
import React from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';

interface Props {
  currentSheetRows: RecordRow[];
  currentIndex: number;
  onSwitch: (isNext: boolean) => void;
}

export default function SwitchRecord(props: Props) {
  const { currentSheetRows, currentIndex, onSwitch } = props;
  const canPrev = currentSheetRows.length > 0 && currentIndex !== 0;
  const canNext = currentSheetRows.length > 0 && currentIndex !== currentSheetRows.length - 1;
  return (
    <React.Fragment>
      <span
        className={cx('prevRecordBtn', { disable: !canPrev, hoverColorPrimary: canPrev })}
        onClick={
          canPrev
            ? () => {
                onSwitch(false);
              }
            : () => {}
        }
      >
        <Tooltip title={_l('上一条')} shortcut={window.isMacOs ? '⌘⇧,' : 'Ctrl+Shift+,'}>
          <Icon icon="arrow-up-border" className="InlineBlock" />
        </Tooltip>
      </span>
      <span
        className={cx('nextRecordBtn', { disable: !canNext, hoverColorPrimary: canNext })}
        onClick={
          canNext
            ? () => {
                onSwitch(true);
              }
            : () => {}
        }
      >
        <Tooltip title={_l('下一条')} shortcut={window.isMacOs ? '⌘⇧.' : 'Ctrl+Shift+.'}>
          <Icon icon="arrow-down-border" className="InlineBlock" />
        </Tooltip>
      </span>
    </React.Fragment>
  );
}

SwitchRecord.propTypes = {
  currentSheetRows: PropTypes.arrayOf(PropTypes.shape({})),
  currentIndex: PropTypes.number,
  onSwitch: PropTypes.func,
};
