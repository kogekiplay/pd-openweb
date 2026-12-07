import { useState } from 'react';
import cx from 'classnames';
import { Tooltip } from 'ming-ui/antd-components';
import sheetAjax from 'src/api/worksheet';
import type { FormControl } from 'src/utils/controlTypes';

interface RefreshButtonProps {
  recordId?: string | undefined;
  item: FormControl;
  worksheetId?: string | undefined;
  onChange: (value: unknown, controlId?: string, item?: FormControl) => void;
}

export default (props: RefreshButtonProps) => {
  const { recordId, item, worksheetId, onChange } = props;
  const [isRefresh, setRefresh] = useState(false);

  return (
    <Tooltip title={isRefresh ? _l('刷新中...') : _l('刷新')} placement="top">
      <span
        className="Font14 mLeft5 textTertiary pointer RefreshBtn hoverColorPrimary"
        onClick={async () => {
          if (isRefresh) return;

          setRefresh(true);

          try {
            const data = await sheetAjax.refreshSummary({ worksheetId, rowId: recordId, controlId: item.controlId });
            if ((item.value || '') !== data) {
              onChange(data, item.controlId, item);
            }
          } catch {
            alert(_l('刷新失败'), 3);
          } finally {
            setRefresh(false);
          }
        }}
      >
        <i className={cx('icon-workflow_cycle', { isLoading: isRefresh })} />
      </span>
    </Tooltip>
  );
};
