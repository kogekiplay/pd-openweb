import { Fragment } from 'react';
import { Menu, MenuItem } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { importAttachmentsDialog } from '../WorksheetBody/ImportAttachments';
import type { FormControl } from 'src/utils/controlTypes';

export default function ImportMenu(props: {
  isCharge: boolean;
  allowAdd: boolean;
  controls: FormControl[];
  projectId: string;
  appId: string;
  worksheetId: string;
  viewId: string;
  worksheetName: string;
  onMenuClick?: () => void;
  className?: string;
}) {
  const {
    isCharge,
    allowAdd,
    controls,
    projectId,
    appId,
    worksheetId,
    viewId,
    worksheetName,
    onMenuClick = () => {},
    className = '',
  }: { controls: FormControl[]; [key: string]: any } = props;

  return (
    <Menu className={className}>
      {allowAdd && (
        <MenuItem
          data-event="importExcel"
          onClick={() => {
            onMenuClick();
            void import('../WorksheetBody/ImportDataFromExcel').then(
              ({ importDataFromExcel }) => importDataFromExcel({ isCharge, appId, worksheetId, worksheetName }),
              () => alert(_l('加载失败，请重试'), 3),
            );
          }}
        >
          {_l('导入 Excel')}
        </MenuItem>
      )}
      {controls.some((control: FormControl) => control.type === 14) ? (
        <MenuItem
          data-event="importAttachments"
          disabled={!controls.some((control: FormControl) => control.type === 14)}
          onClick={() => {
            onMenuClick();
            importAttachmentsDialog({ controls, projectId, appId, worksheetId, viewId, allowAdd });
          }}
        >
          {_l('导入附件')}
        </MenuItem>
      ) : (
        <Tooltip
          placement="bottom"
          title={
            <Fragment>
              <div>{_l('表单中缺少附件类型字段，无法导入附件。')}</div>
              <div>{_l('请联系应用管理员配置附件字段。')}</div>
            </Fragment>
          }
        >
          <MenuItem data-event="importAttachments" disabled>
            {_l('导入附件')}
          </MenuItem>
        </Tooltip>
      )}
    </Menu>
  );
}
